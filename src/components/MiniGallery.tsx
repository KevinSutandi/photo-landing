'use client'

import { useEffect, useRef, useState } from 'react'
import { CDN_BASE, GRADUATION_PHOTOS } from '@/constants/gallery'
import { useLightbox } from '@/hooks/useLightbox'
import GalleryImage from '@/components/gallery/GalleryImage'
import Lightbox from '@/components/gallery/Lightbox'

const photos = GRADUATION_PHOTOS.map((photo) => ({
  ...photo,
  src: photo.src.startsWith('/') ? photo.src : `${CDN_BASE}/${photo.src}`,
}))
const imageUrls = photos.map(({ src }) => src)

function columnsFor(width: number) {
  return width <= 540 ? 2 : width <= 1100 ? 3 : 4
}

export default function MiniGallery() {
  const [columnCount, setColumnCount] = useState(2)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const {
    selectedImage,
    selectedIndex,
    isOpen,
    openLightbox,
    closeLightbox,
    navigateToPrevious,
    navigateToNext,
  } = useLightbox(imageUrls)

  useEffect(() => {
    const update = () => setColumnCount(columnsFor(window.innerWidth))
    update()
    window.addEventListener('resize', update, { passive: true })
    return () => window.removeEventListener('resize', update)
  }, [])

  const columns = Array.from({ length: columnCount }, () => [] as number[])
  const heights = Array<number>(columnCount).fill(0)
  for (const [index, photo] of photos.entries()) {
    const column = heights.indexOf(Math.min(...heights))
    columns[column].push(index)
    heights[column] += photo.height / photo.width + 0.035
  }

  return (
    <section
      id="curated-gallery"
      className="photo-work"
      aria-labelledby="work-title"
    >
      <div className="photo-section-header">
        <p className="photo-eyebrow">Selected work</p>
        <h2 id="work-title" className="photo-heading">
          Moments that matter.
        </h2>
        <p>
          Graduation days, from quiet portraits to the photos your friends will
          keep sending each other.
        </p>
      </div>
      <div className="photo-masonry">
        {columns.map((indices, column) => (
          <div className="photo-masonry-column" key={column}>
            {indices.map((index) => (
              <GalleryImage
                key={photos[index].src}
                {...photos[index]}
                onClick={(event) => {
                  trigger.current = event.currentTarget
                  openLightbox(photos[index].src, index)
                }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="photo-work-footer">
        <a
          className="photo-button photo-button-outline"
          href="https://gallery.kevinsutandi.com"
        >
          Browse full galleries
        </a>
      </div>
      {isOpen && selectedImage && (
        <Lightbox
          imageSrc={selectedImage}
          alt={photos[selectedIndex].alt}
          currentIndex={selectedIndex}
          totalImages={photos.length}
          onPrevious={navigateToPrevious}
          onNext={navigateToNext}
          onClose={() => {
            closeLightbox()
            requestAnimationFrame(() => trigger.current?.focus())
          }}
        />
      )}
    </section>
  )
}
