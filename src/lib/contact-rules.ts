export const CONTACT_TURNSTILE_ACTION = 'photo_enquiry'

export const contactEventTypes = [
  { value: 'graduation', label: 'Graduation' },
  { value: 'pre-wedding', label: 'Pre-Wedding' },
  { value: 'corporate', label: 'Corporate Event' },
  { value: 'portrait', label: 'Portrait Session' },
  { value: 'other', label: 'Other' },
] as const

export const contactLimits = {
  name: 120,
  email: 254,
  phone: 40,
  refferer: 240,
  message: 3000,
} as const

// Only one mailbox, without display-name or recipient-list syntax.
const emailPattern =
  /^[-a-z0-9.!#$%&'*+/=?^_`{|}~]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i

export const isContactEmail = (value: string) =>
  value.length <= contactLimits.email && emailPattern.test(value)
