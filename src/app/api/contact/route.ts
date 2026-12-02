import { Resend } from 'resend'
import {
  handleContactRequest,
  type ContactEnquiry,
} from '@/lib/contact-request'
import {
  ClientConfirmationEmail,
  AdminNotificationEmail,
} from '@/lib/email-templates'

const sender = 'noreply@kevinsutandi.com'

async function deliverEnquiry(data: ContactEnquiry) {
  // Keep development and non-production Vercel previews email-free by default.
  if (
    process.env.CONTACT_DISABLE_EMAILS === 'true' ||
    process.env.NODE_ENV !== 'production' ||
    (process.env.VERCEL === '1' && process.env.VERCEL_ENV !== 'production')
  ) {
    throw new Error('Contact delivery disabled for this preview')
  }

  const resend = new Resend(process.env.RESEND_API_KEY)
  const notification = await resend.emails.send({
    from: `Website Contact Form <${sender}>`,
    to: ['kevinesutandi@gmail.com'],
    replyTo: data.email,
    subject: `New Photography Inquiry from ${data.name}`,
    react: AdminNotificationEmail({ formData: data }),
  })
  if (notification.error || !notification.data?.id) {
    throw new Error('Contact notification was not accepted')
  }

  // A confirmation failure must not ask the customer to re-submit an enquiry
  // Kevin has already received.
  try {
    const confirmation = await resend.emails.send({
      from: `Kevin Sutandi Photography <${sender}>`,
      to: [data.email],
      subject: 'Thank you for your photography inquiry!',
      react: ClientConfirmationEmail({ name: data.name }),
    })
    if (confirmation.error || !confirmation.data?.id) {
      console.error('Contact form confirmation was not accepted')
    }
  } catch {
    console.error('Contact form confirmation delivery failed')
  }
}

export async function POST(request: Request) {
  return handleContactRequest(request, {
    env: {
      NEXT_PUBLIC_TURNSTILE_SITE_KEY:
        process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
      TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
      CONTACT_TURNSTILE_REQUIRED: process.env.CONTACT_TURNSTILE_REQUIRED,
      CONTACT_TURNSTILE_HOSTNAMES: process.env.CONTACT_TURNSTILE_HOSTNAMES,
      VERCEL: process.env.VERCEL,
    },
    deliver: deliverEnquiry,
  })
}

export function GET() {
  return Response.json(
    { error: 'Method not allowed' },
    { status: 405, headers: { Allow: 'POST' } },
  )
}
