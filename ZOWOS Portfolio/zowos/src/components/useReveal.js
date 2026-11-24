import { useEffect, useRef, useState } from 'react'

// Does the visitor's device ask for less motion? (OS accessibility setting)
function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// useReveal = "tell me when this element first enters the screen".
//
// Usage:
//   const [ref, isVisible] = useReveal()
//   <div ref={ref} className={isVisible ? 'shown' : 'hidden'} />
//
// - It uses the browser's IntersectionObserver, so there is no scroll listener
//   running on every pixel of scrolling.
// - It fires ONCE: after the first time the element is seen, the observer is
//   disconnected and the element stays visible. Nothing replays.
// - If the visitor prefers reduced motion (or the browser has no
//   IntersectionObserver), it starts as "visible" so nothing is hidden or animated.
function useReveal({ threshold = 0.1, rootMargin = '0px 0px -5% 0px' } = {}) {
  const ref = useRef(null)

  // Lazy initial value: decided once, before the first paint, so there is no flash.
  const [isVisible, setIsVisible] = useState(
    () => prefersReducedMotion() || !('IntersectionObserver' in window),
  )

  useEffect(() => {
    // Already visible (reduced motion, or revealed earlier): nothing to watch.
    if (isVisible) return

    const element = ref.current
    if (!element) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true)   // the only state update this element ever makes
          observer.disconnect() // stop watching: the reveal never repeats
        }
      },
      { threshold, rootMargin },
    )

    observer.observe(element)

    // Cleanup: if the component unmounts before it is seen, stop observing.
    return () => observer.disconnect()
  }, [isVisible, threshold, rootMargin])

  return [ref, isVisible]
}

export default useReveal
