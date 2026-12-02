const assert = require('node:assert/strict')
const test = require('node:test')
const { handleContactRequest } = require(process.env.CONTACT_TEST_BUILD)

const normal = {
  name: '  Léa Nguyen  ',
  email: 'lea+grad@example.com',
  date: '2027-01-22 15:00:00',
  eventType: 'graduation',
  message: 'Graduation portraits near UNSW, followed by a few family photos.',
  honeypot: '',
}

const configured = {
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: 'mock-site-key',
  TURNSTILE_SECRET_KEY: 'mock-secret',
  CONTACT_TURNSTILE_REQUIRED: 'true',
}

function makeRequest(body, headers = {}) {
  return new Request('http://localhost/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

function run(request, options) {
  const deliveries = []
  const verifications = []
  const verifiedResponse = options?.result ?? {
    success: true,
    action: 'photo_enquiry',
    hostname: 'www.kevinsutandi.com',
  }
  const response = handleContactRequest(request, {
    env: options?.env ?? {},
    now: options?.now,
    deliver: async (enquiry) => {
      if (options?.failDelivery) throw new Error('Mock transport failure')
      deliveries.push(enquiry)
    },
    verifyFetch: async (url, init) => {
      verifications.push({ url, init })
      if (options?.failVerify) throw new Error('Mock verification unavailable')
      return Response.json(verifiedResponse, {
        status: options?.providerStatus ?? 200,
      })
    },
  })
  return { response, deliveries, verifications }
}

test('valid ordinary booking is normalized and delivered with no provider when disabled', async () => {
  const { response, deliveries, verifications } = run(makeRequest(normal))
  assert.equal((await response).status, 200)
  assert.deepEqual(deliveries, [
    {
      name: 'Léa Nguyen',
      email: normal.email,
      date: normal.date,
      eventType: normal.eventType,
      message: normal.message,
      phone: '',
      refferer: '',
    },
  ])
  assert.equal(verifications.length, 0)
})

test('filled honeypot does not deliver', async () => {
  const { response, deliveries, verifications } = run(
    makeRequest({ ...normal, honeypot: 'a nonempty hidden field' }),
    { env: configured },
  )
  assert.equal((await response).status, 200)
  assert.equal(deliveries.length, 0)
  assert.equal(verifications.length, 0)
})

for (const [label, body, status, headers] of [
  ['malformed JSON', '{', 400],
  ['non-object JSON', [], 400],
  ['unexpected input types', { ...normal, message: {} }, 400],
  ['unsupported event value', { ...normal, eventType: 'unknown' }, 400],
  ['nonsense date', { ...normal, date: 'tomorrow maybe' }, 400],
  ['blank enquiry', { ...normal, message: '  ' }, 400],
  ['oversized individual field', { ...normal, message: 'x'.repeat(3001) }, 400],
  ['oversized stream', { ...normal, message: 'x'.repeat(17000) }, 413],
  [
    'cross-site browser submission',
    normal,
    403,
    { 'Sec-Fetch-Site': 'cross-site' },
  ],
  ['non-JSON request', normal, 415, { 'Content-Type': 'text/plain' }],
]) {
  test(label, async () => {
    const { response, deliveries } = run(makeRequest(body, headers))
    assert.equal((await response).status, status)
    assert.equal(deliveries.length, 0)
  })
}

test('verified host and purpose deliver without sharing enquiry fields with the provider', async () => {
  const { response, deliveries, verifications } = run(
    makeRequest({ ...normal, turnstileToken: 'mock-token' }),
    { env: configured },
  )
  assert.equal((await response).status, 200)
  assert.equal(deliveries.length, 1)
  assert.equal(verifications.length, 1)
  assert.deepEqual(Object.fromEntries(verifications[0].init.body), {
    secret: 'mock-secret',
    response: 'mock-token',
  })
})

test('missing token or incomplete required config is never delivered', async () => {
  const missingToken = run(makeRequest(normal), { env: configured })
  const missingSecret = run(makeRequest(normal), {
    env: { ...configured, TURNSTILE_SECRET_KEY: undefined },
  })
  const missingKeys = run(makeRequest(normal), {
    env: { CONTACT_TURNSTILE_REQUIRED: 'true' },
  })
  assert.equal((await missingToken.response).status, 403)
  assert.equal((await missingSecret.response).status, 503)
  assert.equal((await missingKeys.response).status, 503)
  for (const result of [missingToken, missingSecret, missingKeys]) {
    assert.equal(result.deliveries.length, 0)
    assert.equal(result.verifications.length, 0)
  }
})

for (const [label, options, status] of [
  [
    'unsuccessful or already used challenge',
    { result: { success: false } },
    403,
  ],
  [
    'wrong purpose',
    {
      result: {
        success: true,
        action: 'other',
        hostname: 'www.kevinsutandi.com',
      },
    },
    403,
  ],
  [
    'wrong hostname',
    {
      result: {
        success: true,
        action: 'photo_enquiry',
        hostname: 'another.example',
      },
    },
    403,
  ],
  ['verification network unavailable', { failVerify: true }, 503],
  ['verification HTTP error', { providerStatus: 503 }, 503],
  ['email transport failure', { failDelivery: true }, 503],
]) {
  test(label + ' does not deliver', async () => {
    const { response, deliveries } = run(
      makeRequest({ ...normal, turnstileToken: 'mock-token' }),
      {
        env: configured,
        ...options,
      },
    )
    assert.equal((await response).status, status)
    assert.equal(deliveries.length, 0)
  })
}

test('Vercel limit returns Retry-After and accepts after the window', async () => {
  const headers = { 'x-vercel-forwarded-for': '192.0.2.44' }
  const submitAt = (ms) =>
    run(makeRequest(normal, headers), { env: { VERCEL: '1' }, now: () => ms })
  for (let i = 0; i < 6; i++)
    assert.equal((await submitAt(1000).response).status, 200)
  const limited = submitAt(1001)
  const response = await limited.response
  assert.equal(response.status, 429)
  assert.equal(response.headers.get('Retry-After'), '900')
  assert.equal(limited.deliveries.length, 0)
  assert.equal((await submitAt(901000).response).status, 200)
})

test('non-Vercel or absent trusted address does not use a shared limiter bucket', async () => {
  for (let i = 0; i < 8; i++) {
    assert.equal(
      (
        await run(
          makeRequest(normal, { 'x-vercel-forwarded-for': '192.0.2.45' }),
        ).response
      ).status,
      200,
    )
    assert.equal(
      (
        await run(makeRequest(normal, { 'x-forwarded-for': '192.0.2.46' }), {
          env: { VERCEL: '1' },
        }).response
      ).status,
      200,
    )
  }
})
