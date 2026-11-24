// Vinyl engine: record spin + constellation pulse.
// Same pattern as networkEngine.js: React mounts/unmounts it, the animation itself
// runs outside React (one requestAnimationFrame loop), so playing never causes re-renders.
//
// The loop only runs while there is something to animate (spinning or pulsing).
// When everything is at rest it stops completely and costs nothing.

const TAU = Math.PI * 2

const RING_POINTS = 44
const DUST_COUNT = 46

// Spin feel (exponential easing rates, per second)
const SPIN_UP_RATE = 1.3
const SPIN_DOWN_RATE = 1.8

// Pulse feel
const FADE_IN_RATE = 2.4
const FADE_OUT_RATE = 1.5

// Geometry, as fractions of the stage width. The disc itself is 0.36 (72% / 2).
const RING_RADIUS = 0.425
const BREATH_RADIUS = 0.03 // extra radius at full audio level

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const rand = (min, max) => min + Math.random() * (max - min)

export function createVinylEngine({ stage, spinner, canvas, getSpectrum, spinSpeed }) {
  const ctx = canvas.getContext('2d')

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  let reduced = motionQuery.matches

  let playing = false

  // Spin state
  let angle = 0
  let velocity = 0
  let appliedAngle = null

  // Pulse state
  let intensity = 0 // 0 = invisible, 1 = fully shown (eased)
  let level = 0 // smoothed audio level, 0..1

  // Loop state
  let rafId = 0
  let last = 0
  let time = 0

  // Canvas state
  let size = 0

  // ---------- Constellation ring: points, gaps and chords ----------

  const ring = Array.from({ length: RING_POINTS }, (_, i) => {
    // Bass sits at the bottom of the ring, treble at the top, mirrored left/right.
    const fold = Math.abs((i / RING_POINTS) * 2 - 1)
    return {
      angle: (i / RING_POINTS) * TAU - Math.PI / 2,
      jitter: rand(-0.01, 0.01),
      phase: rand(0, TAU),
      speed: rand(0.9, 2.1),
      size: rand(0.8, 1.7),
      bin: 2 + Math.floor(fold * 38),
      gap: Math.random() < 0.16, // a few broken segments make it read as a constellation
      chord: i % 6 === 0 ? 3 : i % 9 === 4 ? 2 : 0,
      x: 0,
      y: 0,
      lit: 0,
    }
  })

  // Sparse stars scattered in the space between the record and the outer ring
  const dust = Array.from({ length: DUST_COUNT }, () => ({
    angle: rand(0, TAU),
    radius: rand(0.385, 0.495),
    drift: rand(0.4, 1.4),
    phase: rand(0, TAU),
    speed: rand(0.5, 1.6),
    size: rand(0.5, 1.2),
    base: rand(0.35, 0.9),
  }))

  // ---------- Spin ----------

  function applyAngle() {
    const value = reduced ? 0 : Math.round(angle * 100) / 100
    if (value === appliedAngle) return
    appliedAngle = value
    spinner.style.transform = value ? `rotate(${value}deg)` : ''
    spinner.style.setProperty('--vinyl-counter-angle', `${-value}deg`)
  }

  // Returns true while the spin still needs frames.
  function stepSpin(dt) {
    if (reduced) {
      angle = 0
      velocity = 0
      applyAngle()
      return false
    }

    const target = playing ? spinSpeed : 0
    velocity += (target - velocity) * (1 - Math.exp(-dt * (playing ? SPIN_UP_RATE : SPIN_DOWN_RATE)))
    if (!playing && velocity < 0.3) velocity = 0

    angle = (angle + velocity * dt) % 360
    applyAngle()
    return playing || velocity > 0
  }

  // ---------- Pulse ----------

  function measureLevel(spectrum, dt) {
    let target = 0
    if (spectrum) {
      let sum = 0
      for (let i = 1; i <= 32; i++) sum += spectrum[i]
      target = clamp((sum / 32 / 255 - 0.15) * 2.2, 0, 1)
    }
    level += (target - level) * (1 - Math.exp(-dt * (target > level ? 18 : 4)))
  }

  function drawPulse(t, strength, lvl, spectrum, animate) {
    if (!ctx || strength <= 0.002 || !size) return
    ctx.clearRect(0, 0, size, size)

    const cx = size / 2
    const cy = size / 2
    const k = clamp(size / 500, 0.7, 1.25)

    const breathe = animate ? Math.sin(t * 0.9) * 0.007 + Math.sin(t * 0.41 + 1.3) * 0.004 : 0
    const baseRadius = size * (RING_RADIUS + breathe * strength)
    const radius = baseRadius + size * BREATH_RADIUS * lvl
    const drift = animate ? t * 0.025 : 0

    for (const p of ring) {
      const bin = spectrum ? spectrum[p.bin] / 255 : 0
      const local = animate ? bin * 0.7 + lvl * 0.3 : 0
      const r = radius + size * (p.jitter + local * 0.022)
      const a = p.angle + drift

      p.x = cx + Math.cos(a) * r
      p.y = cy + Math.sin(a) * r

      const twinkle = animate ? 0.55 + 0.45 * Math.sin(t * p.speed + p.phase) : 0.8
      p.lit = clamp(twinkle * (0.6 + 0.8 * local), 0, 1)
    }

    ctx.lineWidth = 1
    ctx.lineCap = 'round'

    // The thin continuous ring
    ctx.strokeStyle = `rgba(167, 139, 250, ${(strength * (0.1 + 0.1 * lvl)).toFixed(3)})`
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, TAU)
    ctx.stroke()

    // Constellation segments between neighbouring stars
    ctx.strokeStyle = `rgba(167, 139, 250, ${(strength * (0.3 + 0.25 * lvl)).toFixed(3)})`
    ctx.beginPath()
    for (let i = 0; i < RING_POINTS; i++) {
      const a = ring[i]
      if (a.gap) continue
      const b = ring[(i + 1) % RING_POINTS]
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
    }
    ctx.stroke()

    // A few faint chords across the ring
    ctx.strokeStyle = `rgba(167, 139, 250, ${(strength * 0.09).toFixed(3)})`
    ctx.beginPath()
    for (let i = 0; i < RING_POINTS; i++) {
      const a = ring[i]
      if (!a.chord) continue
      const b = ring[(i + a.chord) % RING_POINTS]
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
    }
    ctx.stroke()

    // Stars on the ring
    for (const p of ring) {
      const alpha = strength * (0.35 + 0.65 * p.lit)
      const r = p.size * k * (0.9 + 0.5 * p.lit)

      if (p.lit > 0.55) {
        ctx.fillStyle = `rgba(167, 139, 250, ${(alpha * 0.18).toFixed(3)})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, r * 3.2, 0, TAU)
        ctx.fill()
      }

      ctx.fillStyle = `rgba(229, 217, 255, ${alpha.toFixed(3)})`
      ctx.beginPath()
      ctx.arc(p.x, p.y, r, 0, TAU)
      ctx.fill()

      if (p.lit > 0.85) {
        ctx.strokeStyle = `rgba(229, 217, 255, ${(alpha * 0.5).toFixed(3)})`
        ctx.beginPath()
        ctx.moveTo(p.x - 4 * k, p.y)
        ctx.lineTo(p.x + 4 * k, p.y)
        ctx.moveTo(p.x, p.y - 4 * k)
        ctx.lineTo(p.x, p.y + 4 * k)
        ctx.stroke()
      }
    }

    // Loose twinkling stars that follow the ring's breathing
    const follow = (radius - size * RING_RADIUS) * 0.6
    for (const d of dust) {
      const a = d.angle + drift * d.drift
      const r = size * (d.radius + (animate ? 0.006 * Math.sin(t * 0.5 + d.phase) : 0)) + follow
      const twinkle = animate ? 0.5 + 0.5 * Math.sin(t * d.speed + d.phase) : 0.6
      const alpha = strength * d.base * twinkle * twinkle

      if (alpha < 0.01) continue

      ctx.fillStyle = `rgba(229, 217, 255, ${alpha.toFixed(3)})`
      ctx.beginPath()
      ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, d.size * k, 0, TAU)
      ctx.fill()
    }
  }

  // Returns true while the pulse still needs frames.
  function stepPulse(dt) {
    if (!ctx) return false
    const target = playing ? 1 : 0
    intensity += (target - intensity) * (1 - Math.exp(-dt * (playing ? FADE_IN_RATE : FADE_OUT_RATE)))

    if (!playing && intensity < 0.004) {
      intensity = 0
      level = 0
      ctx.clearRect(0, 0, size, size)
      return false
    }

    const spectrum = getSpectrum()
    measureLevel(spectrum, dt)
    drawPulse(time, intensity, level, spectrum, true)
    return true
  }

  // ---------- Loop ----------

  function frame(now) {
    if (!last) {
      last = now
      rafId = requestAnimationFrame(frame)
      return
    }

    const dt = clamp((now - last) / 1000, 0, 0.1)
    last = now
    time += dt

    const spinning = stepSpin(dt)
    const pulsing = stepPulse(dt)

    if (spinning || pulsing) {
      rafId = requestAnimationFrame(frame)
    } else {
      rafId = 0
      last = 0
    }
  }

  // Reduced motion: no loop at all. The ring simply appears (static) while playing.
  function renderStatic() {
    intensity = playing ? 1 : 0
    level = 0
    angle = 0
    velocity = 0
    applyAngle()
    drawPulse(0, intensity, 0, null, false)
  }

  function kick() {
    if (reduced) {
      renderStatic()
      return
    }
    if (!rafId) {
      last = 0
      rafId = requestAnimationFrame(frame)
    }
  }

  function stop() {
    cancelAnimationFrame(rafId)
    rafId = 0
    last = 0
  }

  // ---------- Sizing ----------

  function resize() {
    const width = stage.clientWidth
    if (!width) return

    size = width
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(width * dpr)
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    if (!rafId) drawPulse(time, intensity, level, null, !reduced)
  }

  const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null
  if (resizeObserver) resizeObserver.observe(stage)
  else window.addEventListener('resize', resize)
  resize()

  function onMotionPreferenceChange(event) {
    reduced = event.matches
    if (reduced) {
      stop()
      renderStatic()
    } else {
      kick()
    }
  }
  motionQuery.addEventListener('change', onMotionPreferenceChange)

  // ---------- Public API ----------

  return {
    update(next) {
      playing = next.playing
      kick()
    },

    destroy() {
      stop()
      if (resizeObserver) resizeObserver.disconnect()
      else window.removeEventListener('resize', resize)
      motionQuery.removeEventListener('change', onMotionPreferenceChange)
      spinner.style.transform = ''
      spinner.style.removeProperty('--vinyl-counter-angle')
    },
  }
}
