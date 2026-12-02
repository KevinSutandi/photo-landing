'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

interface LightboxProps {
  imageSrc: string
  alt: string
  currentIndex: number
  totalImages: number
  onClose: () => void
  onPrevious: () => void
  onNext: () => void
}

export default function Lightbox({
  imageSrc,
  alt,
  currentIndex,
  totalImages,
  onClose,
  onPrevious,
  onNext,
}: LightboxProps) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    document.body.classList.add('menu-open')
    return () => {
      element?.close()
      document.body.classList.remove('menu-open')
    }
  }, [])

  return (
    <dialog
      className="photo-lightbox"
      ref={dialog}
      aria-label="Portfolio photo"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') {
          event.preventDefault()
          onPrevious()
        }
        if (event.key === 'ArrowRight') {
          event.preventDefault()
          onNext()
        }
      }}
    >
      <button
        type="button"
        className="photo-lightbox-close"
        aria-label="Close photo"
        onClick={onClose}
      >
        <X />
      </button>
      <div className="photo-lightbox-stage">
        <button type="button" aria-label="Previous photo" onClick={onPrevious}>
          <ChevronLeft />
        </button>
        <Image
          src={imageSrc}
          alt={alt}
          width={1280}
          height={1280}
          sizes="(max-width: 700px) 85vw, 1000px"
        />
        <button type="button" aria-label="Next photo" onClick={onNext}>
          <ChevronRight />
        </button>
      </div>
      <p className="photo-lightbox-counter" aria-live="polite">
        {currentIndex + 1} / {totalImages}
      </p>
    </dialog>
  )
}
