import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Maximize2, Pause, Play, X } from 'lucide-react'
import Wordmark from './Wordmark.jsx'
import { useSharedVinylAudio } from './VinylAudioContext.jsx'
import { createVinylEngine } from './vinylEngine.js'
import {
  DISC_FOCUS,
  PLACEHOLDER_SRC,
  PORTRAIT_ALT,
  PORTRAIT_SRC,
  SPIN_DEG_PER_SEC,
} from './vinylConfig.js'
import './VinylPlayer.css'

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

// The portrait fills at most this much of the stage when revealed (percent).
const PORTRAIT_FIT = 96

// Mouse and pen can hover; touch gets a tap instead.
const canHover = (event) => event.pointerType === 'mouse' || event.pointerType === 'pen'

// ---------------------------------------------------------------------------
// Fullscreen: a cinematic enlarged portrait (in-page dialog, Esc or button to close)
// ---------------------------------------------------------------------------
function PortraitLightbox({ open, onClose, src, alt }) {
  const [mounted, setMounted] = useState(false)
  const [shown, setShown] = useState(false)
  const closeRef = useRef(null)

  // Keep it mounted briefly after closing so it can fade out.
  useEffect(() => {
    if (open) {
      setMounted(true)
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)))
      return () => cancelAnimationFrame(id)
    }
    setShown(false)
    const timer = setTimeout(() => setMounted(false), 420)
    return () => clearTimeout(timer)
  }, [open])

  // Escape closes, Tab stays on the close button, the page behind can't scroll.
  useEffect(() => {
    if (!open) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      } else if (event.key === 'Tab') {
        event.preventDefault()
        if (closeRef.current) closeRef.current.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  useEffect(() => {
    if (open && mounted && closeRef.current) closeRef.current.focus({ preventScroll: true })
  }, [open, mounted])

  if (!mounted) return null

  return createPortal(
    <div
      className={`lightbox${shown ? ' is-open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Enlarged portrait"
      onClick={onClose}
    >
      <div className="lightbox__glow" aria-hidden="true" />

      <button ref={closeRef} type="button" className="lightbox__close" onClick={onClose} aria-label="Close enlarged portrait">
        <X size={18} aria-hidden="true" />
        <span>Close</span>
        <kbd aria-hidden="true">Esc</kbd>
      </button>

      <figure className="lightbox__figure" onClick={(event) => event.stopPropagation()}>
        <img className="lightbox__img" src={src} alt={alt} draggable="false" />
        <figcaption className="lightbox__caption">Zeus Angelo Gavira</figcaption>
      </figure>
    </div>,
    document.body,
  )
}

// ---------------------------------------------------------------------------
// The record
// ---------------------------------------------------------------------------
function VinylPlayer() {
  const [portraitSrc, setPortraitSrc] = useState(PORTRAIT_SRC)
  const [portraitFailed, setPortraitFailed] = useState(false)
  const [aspect, setAspect] = useState(0.8)
  const [revealed, setRevealed] = useState(false)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const [everPlayed, setEverPlayed] = useState(false)

  const { status, playing, playbackError, toggle, getSpectrum } = useSharedVinylAudio()
  const unavailable = status === 'unavailable'

  const rootRef = useRef(null)
  const stageRef = useRef(null)
  const spinnerRef = useRef(null)
  const canvasRef = useRef(null)
  const engineRef = useRef(null)
  const fullscreenButtonRef = useRef(null)
  const pointerTypeRef = useRef('')

  // Engine: starts on mount, cleans itself up on unmount.
  useEffect(() => {
    const engine = createVinylEngine({
      stage: stageRef.current,
      spinner: spinnerRef.current,
      canvas: canvasRef.current,
      getSpectrum,
      spinSpeed: SPIN_DEG_PER_SEC,
    })
    engineRef.current = engine
    return () => {
      engine.destroy()
      engineRef.current = null
    }
  }, [getSpectrum])

  useEffect(() => {
    if (engineRef.current) engineRef.current.update({ playing })
  }, [playing])

  useEffect(() => {
    if (playing) setEverPlayed(true)
  }, [playing])

  // Touch reveal: tapping anywhere outside the player (or pressing Escape) folds it back.
  useEffect(() => {
    if (!revealed) return undefined

    const onPointerDown = (event) => {
      if (event.pointerType === 'touch' && rootRef.current && !rootRef.current.contains(event.target)) {
        setRevealed(false)
      }
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setRevealed(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [revealed])

  // ----- Portrait image handling -----

  const handleImageError = () => {
    if (portraitSrc !== PLACEHOLDER_SRC) {
      if (import.meta.env.DEV) {
        console.info('[zoWos vinyl] Portrait not found; showing the bundled placeholder. Check src/components/vinylConfig.js for the configured path.')
      }
      setPortraitSrc(PLACEHOLDER_SRC)
    } else {
      setPortraitFailed(true)
    }
  }

  const handleImageLoad = (event) => {
    const { naturalWidth, naturalHeight } = event.currentTarget
    if (naturalWidth && naturalHeight) setAspect(naturalWidth / naturalHeight)
  }

  // Size of the revealed portrait inside the (square) stage, in its original proportions.
  const ratio = clamp(aspect, 0.4, 2.5)
  const portraitWidth = ratio >= 1 ? PORTRAIT_FIT : PORTRAIT_FIT * ratio
  const portraitHeight = ratio >= 1 ? PORTRAIT_FIT / ratio : PORTRAIT_FIT

  // ----- Interaction -----

  const handlePointerEnter = (event) => {
    if (canHover(event)) setRevealed(true)
  }
  const handlePointerLeave = (event) => {
    if (canHover(event)) setRevealed(false)
  }
  const handlePointerDown = (event) => {
    pointerTypeRef.current = event.pointerType
  }

  // Mouse/pen/keyboard click = play or pause. A touch tap = reveal or fold the portrait
  // (so a tap never fights with playback; the play button is right underneath).
  const handleRecordClick = () => {
    const type = pointerTypeRef.current
    pointerTypeRef.current = ''
    if (type === 'touch') {
      setRevealed((value) => !value)
    }
    setAttempted(true)
    toggle()
  }

  const handlePlayClick = () => {
    setAttempted(true)
    toggle()
  }

  const closeLightbox = useCallback(() => {
    setLightboxOpen(false)
    if (fullscreenButtonRef.current) fullscreenButtonRef.current.focus({ preventScroll: true })
  }, [])

  const playLabel = unavailable
    ? 'Play music (unavailable: no audio file found)'
    : playing
      ? 'Pause music'
      : 'Play music'

  const statusText = playbackError
    || (playing
      ? 'Music playing'
      : unavailable
        ? attempted ? 'Music unavailable: the track could not be loaded or decoded' : ''
        : status === 'loading' && attempted
          ? 'Loading music'
          : everPlayed ? 'Music paused' : '')

  const classes = ['vinyl', playing && 'is-playing', revealed && 'is-revealed', unavailable && 'is-unavailable']
    .filter(Boolean)
    .join(' ')

  return (
    <div ref={rootRef} className={classes} data-audio-status={status}>
      <div
        ref={stageRef}
        className="vinyl__stage"
        style={{
          '--pw': `${portraitWidth.toFixed(2)}%`,
          '--ph': `${portraitHeight.toFixed(2)}%`,
          '--disc-focus': DISC_FOCUS,
        }}
      >
        <div className="vinyl__halo" aria-hidden="true" />
        <canvas ref={canvasRef} className="vinyl__pulse" aria-hidden="true" />

        <button
          type="button"
          className="vinyl__frame"
          aria-label={playLabel}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          onPointerDown={handlePointerDown}
          onClick={handleRecordClick}
        >
          <span ref={spinnerRef} className="vinyl__spinner">
            {!portraitFailed && (
              <span className="vinyl__photo">
                <img
                  className="vinyl__img"
                  src={portraitSrc}
                  alt=""
                  draggable="false"
                  onError={handleImageError}
                  onLoad={handleImageLoad}
                />
              </span>
            )}
            <span className="vinyl__tint" />
            <span className="vinyl__grooves" />
            <span className="vinyl__label">
              <Wordmark size="md" />
            </span>
          </span>
          <span className="vinyl__sheen" />
        </button>
      </div>

      <div className="vinyl__controls">
        <button
          type="button"
          className="vinyl__btn"
          onClick={handlePlayClick}
          aria-label={playLabel}
          aria-disabled={unavailable || undefined}
          title={unavailable ? 'No audio file found' : playLabel}
        >
          {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
        </button>

        <button
          ref={fullscreenButtonRef}
          type="button"
          className="vinyl__btn"
          onClick={() => setLightboxOpen(true)}
          aria-label="View portrait fullscreen"
          aria-haspopup="dialog"
          title="View portrait fullscreen"
        >
          <Maximize2 size={18} aria-hidden="true" />
        </button>
      </div>

      <p className="vinyl__sr" aria-live="polite">{statusText}</p>

      <PortraitLightbox
        open={lightboxOpen}
        onClose={closeLightbox}
        src={portraitFailed ? PLACEHOLDER_SRC : portraitSrc}
        alt={PORTRAIT_ALT}
      />
    </div>
  )
}

export default VinylPlayer
