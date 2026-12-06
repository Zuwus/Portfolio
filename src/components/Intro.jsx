import { useCallback, useEffect, useRef, useState } from 'react'
import { useSharedVinylAudio } from './VinylAudioContext.jsx'
import './Intro.css'

/* ==========================================================================
   SETTINGS
   ========================================================================== */
const STORAGE_KEY = 'zowos-intro-seen'

// The intro moves through "stages":
//   waiting    -> only the W is shown, waiting for a click or tap
//   assembling -> "zo" and "os" slide in to form zoWos, then hold briefly
//   expanding  -> the W becomes a purple light field and the overlay dissolves
//   leaving    -> quick fade used by "Skip intro"
//   done       -> the overlay is removed and the portfolio is fully usable
//
// Some stages end by themselves. Format:  stage: [next stage, milliseconds]
// These times must stay in sync with the animation lengths in Intro.css.
const STAGE_TIMERS = {
  assembling: ['expanding', 1900], // letters slide in (about 1s) + a short hold
  expanding: ['done', 1900],       // light field grows, then the overlay fades out
  leaving: ['done', 450],          // quick fade for "Skip intro"
}

/* ==========================================================================
   HELPERS: decide whether the intro should play at all
   ========================================================================== */
function shouldPlayIntro() {
  // 1. People who prefer reduced motion skip the animated intro entirely.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false

  // 2. DEV TESTING: opening the site with ?intro in the address bar always plays it.
  //    Example: http://localhost:5173/?intro
  if (new URLSearchParams(window.location.search).has('intro')) return true

  // 3. Otherwise play once per browser tab session.
  try {
    return sessionStorage.getItem(STORAGE_KEY) !== 'true'
  } catch {
    return true // storage is blocked, so just play it
  }
}

function markIntroSeen() {
  try {
    sessionStorage.setItem(STORAGE_KEY, 'true')
  } catch {
    // Storage blocked: nothing to do, the intro simply plays again next load.
  }
}

/* ==========================================================================
   COMPONENT
   All intro logic lives here. App.jsx only has to render <Intro />.
   ========================================================================== */
function Intro() {
  // The one piece of state that drives everything: which stage are we in?
  const [stage, setStage] = useState(() => (shouldPlayIntro() ? 'waiting' : 'done'))
  const overlayRef = useRef(null)
  const enteredRef = useRef(false)
  const { playFromStart } = useSharedVinylAudio()
  const isActive = stage !== 'done'

  // Visitor clicks, taps, or presses Enter/Space on the W.
  const handleEnter = useCallback(() => {
    if (stage !== 'waiting' || enteredRef.current) return
    enteredRef.current = true
    markIntroSeen()
    // Start the shared soundtrack in the user's interaction turn, before the
    // intro stage changes. A playback error is handled by the audio hook and
    // never blocks the transition.
    void playFromStart()
    setStage('assembling')
  }, [playFromStart, stage])

  // "Skip intro" button or Escape key. useCallback keeps the same function
  // between renders so the keyboard effect below does not re-subscribe each time.
  const skip = useCallback(() => {
    markIntroSeen()
    setStage((current) => (current === 'done' ? current : 'leaving'))
  }, [])

  // EFFECT 1: timers. When the stage changes, start the timer for that stage.
  // The returned cleanup function cancels the timer if the stage changes again
  // or the component unmounts, so no timer is ever left running.
  useEffect(() => {
    const timer = STAGE_TIMERS[stage]
    if (!timer) return
    const [nextStage, delay] = timer
    const id = setTimeout(() => setStage(nextStage), delay)
    return () => clearTimeout(id)
  }, [stage])

  // EFFECT 2: while the intro is active, lock page scrolling.
  // The cleanup restores the previous values, so scrolling always comes back.
  useEffect(() => {
    if (!isActive) return
    const html = document.documentElement
    const body = document.body
    const previousHtml = html.style.overflow
    const previousBody = body.style.overflow
    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    return () => {
      html.style.overflow = previousHtml
      body.style.overflow = previousBody
    }
  }, [isActive])

  // EFFECT 3: while the intro is active, make the portfolio behind it "inert".
  // Inert content cannot be focused or clicked, so keyboard users can't Tab into
  // a page they cannot see. The cleanup removes it, so the page is never left locked.
  useEffect(() => {
    if (!isActive || !overlayRef.current) return
    const overlay = overlayRef.current
    const others = Array.from(overlay.parentElement.children).filter((el) => el !== overlay)
    others.forEach((el) => el.setAttribute('inert', ''))
    return () => others.forEach((el) => el.removeAttribute('inert'))
  }, [isActive])

  // EFFECT 4: W enters the portfolio; Escape skips the intro.
  useEffect(() => {
    if (!isActive) return
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        skip()
      } else if (stage === 'waiting' && event.key.toLowerCase() === 'w' && !event.repeat) {
        event.preventDefault()
        handleEnter()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleEnter, isActive, skip, stage])

  // All hooks are above this line. Once done, render nothing at all.
  if (stage === 'done') return null

  return (
    // The stage name becomes a CSS class (intro--waiting, intro--assembling, ...).
    // CSS then decides what each stage looks like.
    <div
      ref={overlayRef}
      className={`intro intro--${stage}`}
      role="dialog"
      aria-modal="true"
      aria-label="zoWos introduction"
    >
      <div className="intro__atmosphere" aria-hidden="true" />
      <div className="intro__light" aria-hidden="true" />

      <div className="intro__word">
        <span className="intro__part intro__part--left" aria-hidden="true">zo</span>

        <span className="intro__w-wrap">
          <span className="intro__glow" aria-hidden="true" />
          {/* A real <button>: Enter and Space work automatically, and so does tapping */}
          <button
            type="button"
            className="intro__w"
            onClick={handleEnter}
            aria-label="Enter the zoWos portfolio"
          >
            W
          </button>
        </span>

        <span className="intro__part intro__part--right" aria-hidden="true">os</span>
      </div>

      <p className="intro__hint" aria-hidden="true">Tap or click the W</p>

      <button type="button" className="intro__skip" onClick={skip}>
        Skip intro
      </button>
    </div>
  )
}

export default Intro
