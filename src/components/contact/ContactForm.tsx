'use client'

import { useRef, useState } from 'react'
import { TextInput, Textarea, Select, Group, Stack } from '@mantine/core'
import { DateTimePicker } from '@mantine/dates'
import { useForm } from '@mantine/form'
import { notifications } from '@mantine/notifications'
import {
  contactEventTypes,
  contactLimits,
  isContactEmail,
} from '@/lib/contact-rules'
import ContactChallenge from './ContactChallenge'
import SuccessMessage from './SuccessMessage'

const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()

export default function ContactForm() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  const [challengeVersion, setChallengeVersion] = useState(0)
  const submissionInFlight = useRef(false)

  const form = useForm({
    initialValues: {
      name: '',
      email: '',
      phone: '',
      eventType: '',
      date: '',
      message: '',
      refferer: '',
      honeypot: '',
    },
    validate: {
      name: (value) => (!value.trim() ? 'Name is required' : null),
      email: (value) =>
        !isContactEmail(value.trim()) ? 'Invalid email' : null,
      eventType: (value) => (!value ? 'Please select an event type' : null),
      date: (value) => (!value ? 'Please select a date' : null),
      message: (value) =>
        !value.trim() ? 'Please tell us about your vision' : null,
    },
  })

  const handleSubmit = async (values: typeof form.values) => {
    if (submissionInFlight.current || (turnstileSiteKey && !turnstileToken))
      return
    submissionInFlight.current = true
    setIsSubmitting(true)

    try {
      const submissionData = { ...values, turnstileToken }

      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submissionData),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to submit form')
      }

      setSubmitted(true)
      notifications.show({
        title: 'Message sent successfully!',
        message:
          "Thanks for reaching out. I'll get back to you within 24 hours.",
        color: 'green',
        autoClose: 5000,
      })

      // Reset form after 5 seconds
      setTimeout(() => {
        setSubmitted(false)
        form.reset()
      }, 5000)
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.'

      notifications.show({
        title: 'Error',
        message: errorMessage,
        color: 'red',
        autoClose: 7000,
      })
    } finally {
      submissionInFlight.current = false
      setTurnstileToken(null)
      setChallengeVersion((version) => version + 1)
      setIsSubmitting(false)
    }
  }

  return (
    <div className="animate-reveal-left">
      <div className="bg-warm-white warm-shadow-lg rounded-2xl p-8">
        <h3 className="text-coffee font-acumin-pro-bold mb-6 text-2xl font-bold">
          Quick Contact
        </h3>

        {submitted ? (
          <SuccessMessage />
        ) : (
          <form onSubmit={form.onSubmit(handleSubmit)}>
            <Stack gap="md">
              <Group grow>
                <TextInput
                  label="Your Name"
                  placeholder="Your full name"
                  autoComplete="name"
                  maxLength={contactLimits.name}
                  withAsterisk
                  {...form.getInputProps('name')}
                />

                <TextInput
                  label="Email Address"
                  placeholder="john@example.com"
                  type="email"
                  autoComplete="email"
                  maxLength={contactLimits.email}
                  withAsterisk
                  {...form.getInputProps('email')}
                />
              </Group>

              <Group grow>
                <TextInput
                  label="Phone Number"
                  placeholder="+61 400 000 000"
                  type="tel"
                  autoComplete="tel"
                  maxLength={contactLimits.phone}
                  {...form.getInputProps('phone')}
                />

                <Select
                  label="Event Type"
                  placeholder="Select an event"
                  withAsterisk
                  data={[...contactEventTypes]}
                  {...form.getInputProps('eventType')}
                />
              </Group>

              <DateTimePicker
                required
                withAsterisk
                label="Preferred Date"
                placeholder="Pick date and time"
                timePickerProps={{
                  withDropdown: true,
                  popoverProps: { withinPortal: false },
                  format: '12h',
                }}
                {...form.getInputProps('date')}
              />

              <TextInput
                label="Referrer"
                maxLength={contactLimits.refferer}
                placeholder="Where did you hear about me?"
                {...form.getInputProps('refferer')}
              />

              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '-9999px',
                  opacity: 0,
                  pointerEvents: 'none',
                }}
              >
                <TextInput
                  label="Company website"
                  name="company_website"
                  tabIndex={-1}
                  autoComplete="off"
                  {...form.getInputProps('honeypot')}
                />
              </div>

              <Textarea
                label="Tell me about your vision"
                placeholder="Share your ideas, style preferences, location, and any special moments you'd like to capture..."
                rows={5}
                maxLength={contactLimits.message}
                withAsterisk
                {...form.getInputProps('message')}
              />

              {turnstileSiteKey && (
                <ContactChallenge
                  key={challengeVersion}
                  siteKey={turnstileSiteKey}
                  onTokenChange={setTurnstileToken}
                />
              )}

              <button
                type="submit"
                disabled={
                  isSubmitting || (!!turnstileSiteKey && !turnstileToken)
                }
                className="bg-coffee hover:bg-dark-coffee disabled:bg-coffee/70 text-warm-white warm-shadow-lg flex w-full transform cursor-pointer items-center justify-center space-x-2 rounded-lg px-6 py-4 font-medium transition-all duration-300 hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <div className="border-warm-white/30 border-t-warm-white h-5 w-5 animate-spin rounded-full border-2"></div>
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {turnstileSiteKey && !turnstileToken
                        ? 'Waiting for spam check…'
                        : 'Send Enquiry'}
                    </span>
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                      />
                    </svg>
                  </>
                )}
              </button>
            </Stack>
          </form>
        )}
      </div>
    </div>
  )
}
