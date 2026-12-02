import { isIP } from 'node:net'
import {
  CONTACT_TURNSTILE_ACTION,
  contactEventTypes,
  contactLimits,
  isContactEmail,
} from './contact-rules'

const maxBodyBytes = 16 * 1024
const maxTokenLength = 2048
const rateLimitWindow = 15 * 60 * 1000
const rateLimitCount = 6
const maxTrackedIps = 1024
const vercelRateLimits = new Map<string, { count: number; expires: number }>()

export type ContactEnquiry = {
  name: string
  email: string
  phone: string
  eventType: string
  date: string
  message: string
  refferer: string
}

type ContactEnvironment = {
  NEXT_PUBLIC_TURNSTILE_SITE_KEY?: string
  TURNSTILE_SECRET_KEY?: string
  CONTACT_TURNSTILE_REQUIRED?: string
  CONTACT_TURNSTILE_HOSTNAMES?: string
  VERCEL?: string
}

type ContactDependencies = {
  deliver: (enquiry: ContactEnquiry) => Promise<void>
  env: ContactEnvironment
  verifyFetch?: typeof fetch
  now?: () => number
}

const invalidFormMessage = 'Please check your details and try again.'
const verificationMessage =
  'The spam check did not pass. Please try again or contact me directly.'
const unavailableMessage =
  'The form is temporarily unavailable. Please try again or contact me directly.'

function respond(status: number, error?: string, headers?: HeadersInit) {
  return Response.json(error ? { success: false, error } : { success: true }, {
    status,
    headers,
  })
}

async function readContactJson(request: Request) {
  const declaredLength = request.headers.get('content-length')
  if (declaredLength !== null && Number(declaredLength) > maxBodyBytes) {
    return { response: respond(413, 'This enquiry is too long.') }
  }

  const reader = request.body?.getReader()
  if (!reader) return { response: respond(400, invalidFormMessage) }

  const decoder = new TextDecoder('utf-8', { fatal: true })
  let bytes = 0
  let raw = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxBodyBytes) {
        void reader.cancel().catch(() => undefined)
        return { response: respond(413, 'This enquiry is too long.') }
      }
      raw += decoder.decode(value, { stream: true })
    }

    return { data: JSON.parse(raw + decoder.decode()) as unknown }
  } catch {
    return { response: respond(400, invalidFormMessage) }
  } finally {
    reader.releaseLock()
  }
}

function normalizeField(value: unknown, limit: number, optional = false) {
  if (optional && (value === undefined || value === null)) return ''
  if (typeof value !== 'string' || value.length > limit) return null
  return value.trim()
}

function parseContactEnquiry(
  body: Record<string, unknown>,
): ContactEnquiry | null {
  const name = normalizeField(body.name, contactLimits.name)
  const email = normalizeField(body.email, contactLimits.email)
  const phone = normalizeField(body.phone, contactLimits.phone, true)
  const eventType = normalizeField(body.eventType, 24)
  const date = normalizeField(body.date, 40)
  const message = normalizeField(body.message, contactLimits.message)
  const refferer = normalizeField(body.refferer, contactLimits.refferer, true)

  if (
    !name ||
    /\p{Cc}/u.test(name) ||
    !email ||
    !isContactEmail(email) ||
    phone === null ||
    !eventType ||
    !contactEventTypes.some(({ value }) => value === eventType) ||
    !date ||
    !/^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/.test(
      date,
    ) ||
    !Number.isFinite(Date.parse(date.replace(' ', 'T'))) ||
    !message ||
    refferer === null
  ) {
    return null
  }

  return { name, email, phone, eventType, date, message, refferer }
}

function getVercelClientIp(request: Request, env: ContactEnvironment) {
  // Trust the Vercel-set header only when actually hosted on Vercel; don't
  // take a user-supplied forwarding header or use a shared "unknown" bucket.
  if (env.VERCEL !== '1') return null
  const ip = request.headers.get('x-vercel-forwarded-for')?.trim()
  return ip && isIP(ip) ? ip : null
}

function checkVercelRateLimit(ip: string, now: number) {
  for (const [key, window] of vercelRateLimits) {
    if (now >= window.expires) vercelRateLimits.delete(key)
  }
  const current = vercelRateLimits.get(ip)
  if (current) {
    if (current.count >= rateLimitCount) {
      return Math.ceil((current.expires - now) / 1000)
    }
    current.count += 1
  } else {
    // Bound memory without globally denying legitimate new customers.
    if (vercelRateLimits.size >= maxTrackedIps) {
      const oldest = vercelRateLimits.keys().next().value
      if (oldest !== undefined) vercelRateLimits.delete(oldest)
    }
    vercelRateLimits.set(ip, { count: 1, expires: now + rateLimitWindow })
  }
  return 0
}

async function verifyChallenge(
  body: Record<string, unknown>,
  env: ContactEnvironment,
  fetcher: typeof fetch,
) {
  const siteKey = env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()
  const secret = env.TURNSTILE_SECRET_KEY?.trim()
  const enabled =
    !!siteKey || !!secret || env.CONTACT_TURNSTILE_REQUIRED === 'true'
  if (!enabled) return null

  const hostnameList =
    env.CONTACT_TURNSTILE_HOSTNAMES ?? 'kevinsutandi.com,www.kevinsutandi.com'
  const hostnames = new Set(
    hostnameList
      .split(',')
      .map((host) => host.trim().toLowerCase())
      .filter(Boolean),
  )
  if (!siteKey || !secret || hostnames.size === 0) {
    console.error('Contact form Turnstile configuration is incomplete')
    return respond(503, unavailableMessage)
  }

  const token = body.turnstileToken
  if (
    typeof token !== 'string' ||
    !token.trim() ||
    token.length > maxTokenLength
  ) {
    return respond(403, verificationMessage)
  }

  try {
    const verification = await fetcher(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        body: new URLSearchParams({ secret, response: token }),
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      },
    )
    if (!verification.ok) return respond(503, unavailableMessage)
    const result = await verification.json()
    if (
      result?.success !== true ||
      result.action !== CONTACT_TURNSTILE_ACTION ||
      typeof result.hostname !== 'string' ||
      !hostnames.has(result.hostname.toLowerCase())
    ) {
      return respond(403, verificationMessage)
    }
    return null
  } catch {
    console.error('Contact form Turnstile verification unavailable')
    return respond(503, unavailableMessage)
  }
}

export async function handleContactRequest(
  request: Request,
  { deliver, env, verifyFetch = fetch, now = Date.now }: ContactDependencies,
) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') {
    return respond(403, invalidFormMessage)
  }

  const mediaType = request.headers
    .get('content-type')
    ?.split(';', 1)[0]
    .trim()
    .toLowerCase()
  if (mediaType !== 'application/json') return respond(415, invalidFormMessage)

  const { data, response } = await readContactJson(request)
  if (response) return response
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return respond(400, invalidFormMessage)
  }
  const fields = data as Record<string, unknown>

  // Skip delivery and avoid telling automated submissions which check caught them.
  if (
    fields.honeypot != null &&
    (typeof fields.honeypot !== 'string' || fields.honeypot.trim())
  ) {
    return respond(200)
  }

  const enquiry = parseContactEnquiry(fields)
  if (!enquiry) return respond(400, invalidFormMessage)

  const ip = getVercelClientIp(request, env)
  const retryAfter = ip ? checkVercelRateLimit(ip, now()) : 0
  if (retryAfter) {
    return respond(
      429,
      'Too many attempts. Please try again later or contact me directly.',
      {
        'Retry-After': String(retryAfter),
      },
    )
  }

  const challengeError = await verifyChallenge(fields, env, verifyFetch)
  if (challengeError) return challengeError

  try {
    await deliver(enquiry)
    return respond(200)
  } catch {
    console.error('Contact form enquiry delivery failed')
    return respond(503, unavailableMessage)
  }
}
