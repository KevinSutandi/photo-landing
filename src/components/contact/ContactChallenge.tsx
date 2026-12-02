'use client'

import Script from 'next/script'
import { useEffect, useRef, useState } from 'react'
import { CONTACT_TURNSTILE_ACTION } from '@/lib/contact-rules'

type TurnstileOptions = {
  sitekey: string
  action: string
  appearance: 'interaction-only'
  size: 'flexible' | 'compact'
  'response-field': boolean
  callback: (token: string) => void
  'expired-callback': () => void
  'error-callback': () => void
  'timeout-callback': () => void
}

type Turnstile = {
  render: (container: HTMLElement, options: TurnstileOptions) => string
  remove: (widget: string) => void
  reset: (widget: string) => void
}

const getTurnstile = () =>
  (window as Window & { turnstile?: Turnstile }).turnstile

type Props = {
  siteKey: string
  onTokenChange: (token: string | null) => void
}

export default function ContactChallenge({ siteKey, onTokenChange }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const widget = useRef<string | null>(null)
  const [scriptReady, setScriptReady] = useState(false)
  const [failure, setFailure] = useState<'script' | 'widget' | null>(null)

  useEffect(() => {
    if (!scriptReady || !container.current) return
    const api = getTurnstile()
    if (!api) return

    let active = true
    let id: string
    const showRetry = () => {
      if (!active) return
      onTokenChange(null)
      setFailure('widget')
    }

    try {
      id = api.render(container.current, {
        sitekey: siteKey,
        action: CONTACT_TURNSTILE_ACTION,
        appearance: 'interaction-only',
        size: container.current.clientWidth >= 300 ? 'flexible' : 'compact',
        'response-field': false,
        callback: (token) => {
          if (!active) return
          setFailure(null)
          onTokenChange(token)
        },
        'expired-callback': () => {
          if (active) onTokenChange(null)
        },
        'error-callback': showRetry,
        'timeout-callback': showRetry,
      })
      widget.current = id
    } catch {
      showRetry()
      return
    }

    return () => {
      active = false
      widget.current = null
      api.remove(id)
    }
  }, [onTokenChange, scriptReady, siteKey])

  function retry() {
    const api = getTurnstile()
    if (!widget.current || !api) {
      window.location.reload()
      return
    }
    setFailure(null)
    onTokenChange(null)
    api.reset(widget.current)
  }

  return (
    <>
      <Script
        id="contact-turnstile"
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="lazyOnload"
        onReady={() => {
          if (getTurnstile()) {
            setScriptReady(true)
          } else {
            onTokenChange(null)
            setFailure('script')
          }
        }}
        onError={() => {
          onTokenChange(null)
          setFailure('script')
        }}
      />
      <div ref={container} />
      {failure && (
        <div role="status" className="text-dark-coffee text-sm">
          <p>
            The spam check could not load or complete. You can also{' '}
            <a href="mailto:kevinesutandi@gmail.com" className="underline">
              email me directly
            </a>
            .
          </p>
          <button
            className="font-medium underline"
            type="button"
            onClick={retry}
          >
            {failure === 'script' ? 'Reload page' : 'Retry spam check'}
          </button>
        </div>
      )}
    </>
  )
}
