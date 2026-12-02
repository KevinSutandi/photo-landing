'use client'

import type { MouseEventHandler } from 'react'
import Image from 'next/image'

interface GalleryImageProps {
  src: string
  alt: string
  width: number
  height: number
  onClick: MouseEventHandler<HTMLButtonElement>
}

export default function GalleryImage({
  src,
  alt,
  width,
  height,
  onClick,
}: GalleryImageProps) {
  return (
    <button
      type="button"
      className="photo-tile"
      onClick={onClick}
      aria-label={`View photo: ${alt}`}
    >
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        className="block h-auto w-full"
        sizes="(max-width: 540px) 47vw, (max-width: 1100px) 31vw, (max-width: 1460px) 24vw, 340px"
        loading="lazy"
      />
    </button>
  )
}
