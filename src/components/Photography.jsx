import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import Reveal from './Reveal.jsx'
import './Photography.css'

/* ==========================================================================
   DATA: the whole gallery lives here, separate from the layout below.

   PLACEHOLDERS: these six entries are temporary. The titles and categories are
   only labels; the images shown until you add your own are generated
   placeholders, NOT photographs taken by you.

   TO USE YOUR OWN PHOTOS:
     1. Put the image files in the `public/photography/` folder
        (JPG or WebP, about 1600-2400px on the long edge is plenty).
     2. Keep the file names below, or change `src` to match your file names.
        Nothing else needs to change: once the file exists, it replaces the
        placeholder automatically.
     3. Write a real `alt` for each photo (what the picture shows, for people
        who use screen readers). If you leave `alt` empty, "Title, Category" is used.
     4. Change `title` and `category` whenever you like.
     5. `focus` (optional) decides which part of the photo stays visible when the
        tile crops it: 'center', 'top', 'bottom', 'left', or '30% 70%' (x y).
        The fullscreen viewer always shows the whole photo, uncropped.

   LAYOUT: the first photo is the large featured one. Photos 2 to 6 fill the
   supporting positions defined in Photography.css.
   ========================================================================== */
const PHOTOS = [
  {
    id: 'open-skies',
    title: 'Open Skies',
    category: 'Landscape',
    src: '/photography/featured.jpg',
    alt: '',
    focus: 'center',
  },
  {
    id: 'after-hours',
    title: 'After Hours',
    category: 'Street',
    src: '/photography/photo-01.jpg',
    alt: '',
    focus: 'center',
  },
  {
    id: 'geometry',
    title: 'Geometry',
    category: 'Architecture',
    src: '/photography/photo-02.jpg',
    alt: '',
    focus: 'center',
  },
  {
    id: 'little-things',
    title: 'Little Things',
    category: 'Nature',
    src: '/photography/photo-03.jpg',
    alt: '',
    focus: 'center',
  },
  {
    id: 'human-moments',
    title: 'Human Moments',
    category: 'Portrait',
    src: '/photography/photo-04.jpg',
    alt: '',
    focus: 'center',
  },
  {
    id: 'passing-lights',
    title: 'Passing Lights',
    category: 'Experimental',
    src: '/photography/photo-05.jpg',
    alt: '',
    focus: 'center',
  },
]

// The CSS defines 6 placeholder looks (data-tone 1 to 6).
const PLACEHOLDER_TONES = 6

/* ==========================================================================
   SMALL COMPONENT: PhotoImage
   Shows the real image when it loads. If there is no `src`, or the file is
   missing (a broken link), it shows a labeled placeholder instead, so there
   is never a broken-image icon.
   ========================================================================== */
function PhotoImage({ photo, index, className = '', loading = 'lazy' }) {
  // Starts as "failed" when there is no src at all.
  const [failed, setFailed] = useState(!photo.src)
  const label = `${photo.title}, ${photo.category}`

  if (failed) {
    return (
      <span
        className={`photo-placeholder ${className}`}
        data-tone={(index % PLACEHOLDER_TONES) + 1}
        role="img"
        aria-label={`Placeholder image for ${label}`}
      >
        <span className="photo-placeholder__tag">Placeholder image</span>
      </span>
    )
  }

  return (
    <img
      className={className}
      src={photo.src}
      alt={photo.alt || label}
      loading={loading}
      draggable="false"
      style={photo.focus ? { objectPosition: photo.focus } : undefined}
      onError={() => setFailed(true)}
    />
  )
}

/* ==========================================================================
   LIGHTBOX: the fullscreen viewer.
   It is only mounted while it is open, so every effect below starts when it
   opens and cleans itself up when it closes.
   ========================================================================== */
function Lightbox({ photos, index, onClose, onPrevious, onNext }) {
  const dialogRef = useRef(null)
  const closeButtonRef = useRef(null)
  const touchStart = useRef(null) // where a finger first touched, for swipes
  const photo = photos[index]

  // EFFECT 1: lock page scrolling while the viewer is open.
  // The scrollbar's width is added back as padding so the page does not jump sideways.
  // The cleanup restores the previous values, so scrolling always comes back.
  useEffect(() => {
    const html = document.documentElement
    const body = document.body
    const previous = {
      html: html.style.overflow,
      body: body.style.overflow,
      padding: body.style.paddingRight,
    }
    const scrollbarWidth = window.innerWidth - html.clientWidth

    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`

    return () => {
      html.style.overflow = previous.html
      body.style.overflow = previous.body
      body.style.paddingRight = previous.padding
    }
  }, [])

  // EFFECT 2: move keyboard focus into the viewer when it opens.
  useEffect(() => {
    closeButtonRef.current?.focus()
  }, [])

  // EFFECT 3: keyboard controls. Escape closes, arrows navigate, and Tab stays
  // inside the viewer (a "focus trap") so keyboard users cannot tab into the
  // page hidden behind it.
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      } else if (event.key === 'ArrowLeft') {
        onPrevious()
      } else if (event.key === 'ArrowRight') {
        onNext()
      } else if (event.key === 'Tab' && dialogRef.current) {
        const buttons = dialogRef.current.querySelectorAll('button')
        const first = buttons[0]
        const last = buttons[buttons.length - 1]
        const active = document.activeElement

        if (!dialogRef.current.contains(active)) {
          event.preventDefault()
          first.focus()
        } else if (event.shiftKey && active === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && active === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, onPrevious, onNext])

  // EFFECT 4: quietly preload the neighbouring photos so Previous/Next feels
  // instant. Photos without a src (placeholders) are skipped.
  useEffect(() => {
    ;[index - 1, index + 1].forEach((i) => {
      const neighbour = photos[(i + photos.length) % photos.length]
      if (neighbour.src) {
        const preload = new Image()
        preload.src = neighbour.src
      }
    })
  }, [index, photos])

  // Clicking the dark area around the photo closes the viewer. Clicks on the
  // photo or the buttons do not, because their `target` is not the backdrop itself.
  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) onClose()
  }

  // Touch: swipe left for next, swipe right for previous. It only counts a
  // mostly-horizontal swipe, so scrolling or tapping never triggers it.
  const handleTouchStart = (event) => {
    const touch = event.touches[0]
    touchStart.current = { x: touch.clientX, y: touch.clientY }
  }

  const handleTouchEnd = (event) => {
    const start = touchStart.current
    touchStart.current = null
    if (!start) return

    const touch = event.changedTouches[0]
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y

    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) onNext()
      else onPrevious()
    }
  }

  return (
    <div
      ref={dialogRef}
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="Photograph viewer"
      onClick={handleBackdropClick}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <button
        ref={closeButtonRef}
        type="button"
        className="lightbox__button lightbox__close"
        onClick={onClose}
        aria-label="Close viewer"
      >
        <X size={22} aria-hidden="true" />
      </button>

      <button
        type="button"
        className="lightbox__button lightbox__nav lightbox__nav--previous"
        onClick={onPrevious}
        aria-label="Previous photograph"
      >
        <ChevronLeft size={26} aria-hidden="true" />
      </button>

      <figure className="lightbox__figure">
        {/* key={photo.id}: a fresh PhotoImage per photo, so one missing file
            never makes the next photo show a placeholder by mistake. */}
        <PhotoImage
          key={photo.id}
          photo={photo}
          index={index}
          className="lightbox__media"
          loading="eager"
        />
        {/* aria-live announces the new photo to screen readers when navigating */}
        <figcaption className="lightbox__caption" aria-live="polite">
          <span className="lightbox__category">{photo.category}</span>
          <span className="lightbox__title">{photo.title}</span>
          <span className="lightbox__count">
            {index + 1} / {photos.length}
          </span>
        </figcaption>
      </figure>

      <button
        type="button"
        className="lightbox__button lightbox__nav lightbox__nav--next"
        onClick={onNext}
        aria-label="Next photograph"
      >
        <ChevronRight size={26} aria-hidden="true" />
      </button>
    </div>
  )
}

/* ==========================================================================
   SECTION: heading, then the asymmetrical gallery, then the viewer.
   ========================================================================== */
function Photography() {
  // `activeIndex` is the one piece of state: which photo is open, or null (closed).
  const [activeIndex, setActiveIndex] = useState(null)
  const triggerRef = useRef(null) // the tile that opened the viewer

  const openLightbox = (index, event) => {
    triggerRef.current = event.currentTarget
    setActiveIndex(index)
  }

  // useCallback keeps these functions identical between renders, so the
  // keyboard effect inside Lightbox does not re-subscribe every time.
  // Wrapping with % lets "next" on the last photo go back to the first.
  const closeLightbox = useCallback(() => setActiveIndex(null), [])
  const showPrevious = useCallback(
    () => setActiveIndex((i) => (i - 1 + PHOTOS.length) % PHOTOS.length),
    [],
  )
  const showNext = useCallback(
    () => setActiveIndex((i) => (i + 1) % PHOTOS.length),
    [],
  )

  // When the viewer closes, return keyboard focus to the tile that opened it.
  useEffect(() => {
    if (activeIndex === null && triggerRef.current) {
      triggerRef.current.focus({ preventScroll: true })
      triggerRef.current = null
    }
  }, [activeIndex])

  return (
    <section id="photography" className="photography" aria-labelledby="photography-title">
      <div className="photography__inner container">
        <header className="photography__header">
          <Reveal as="p" className="photography__label">
            Photography
          </Reveal>
          <Reveal as="h2" id="photography-title" className="photography__title" delay={80}>
            Through My Lens
          </Reveal>
          <Reveal as="p" className="photography__subtitle" delay={160}>
            A collection of places, people, details, and moments worth keeping.
          </Reveal>
        </header>

        <div className="photography__gallery">
          {/* Each tile is wrapped in <Reveal> (the grid item) so the scroll reveal
              and the tile's own hover effect never share a transition.
              The class photography__item--N tells the CSS where tile N goes. */}
          {PHOTOS.map((photo, index) => (
            <Reveal
              key={photo.id}
              className={`photography__item photography__item--${index + 1}`}
              delay={(index % 3) * 100}
            >
              {/* A real <button>: keyboard (Enter/Space) and touch work automatically */}
              <button
                type="button"
                className="photo"
                onClick={(event) => openLightbox(index, event)}
                aria-haspopup="dialog"
                aria-label={`View ${photo.title}, ${photo.category}, larger`}
              >
                <PhotoImage photo={photo} index={index} className="photo__image" />

                <span className="photo__caption">
                  <span className="photo__category">{photo.category}</span>
                  <span className="photo__title">{photo.title}</span>
                </span>

                <span className="photo__number" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </button>
            </Reveal>
          ))}
        </div>
      </div>

      {/* The viewer is "portaled" to <body>. A scroll-reveal wrapper uses
          transforms, and a transformed parent would break position: fixed. */}
      {activeIndex !== null &&
        createPortal(
          <Lightbox
            photos={PHOTOS}
            index={activeIndex}
            onClose={closeLightbox}
            onPrevious={showPrevious}
            onNext={showNext}
          />,
          document.body,
        )}
    </section>
  )
}

export default Photography