
// Living Network — Silent Pulse + Shooting Star + Constellation Drift

const DESKTOP = { maxParticles: 90, areaPerParticle: 15000, linkDistance: 130, maxDpr: 2, minFrameMs: 0 }
const TOUCH = { maxParticles: 38, areaPerParticle: 26000, linkDistance: 105, maxDpr: 1.5, minFrameMs: 33 }

// Silent Pulse
const CURSOR_RADIUS = 150
const PUSH_STRENGTH = 0.09
const PUSH_TWIST = 0.3
const CURSOR_EASE = 0.12
const DISTURBANCE_DECAY = 0.95
const CONNECTION_BRIGHTNESS = 1.2
const CONNECTION_FADE = 0.93
const STILL_CURSOR_PUSH = 0.2

// Shooting Star
const STAR_MIN_GAP = 14000
const STAR_MAX_GAP = 24000
const STAR_MIN_DURATION = 0.9
const STAR_MAX_DURATION = 1.35
const STAR_MIN_LENGTH = 90
const STAR_MAX_LENGTH = 145
const STAR_STRENGTH = 0.72

// Constellation Drift
const CONSTELLATION_MIN_GAP = 3800
const CONSTELLATION_MAX_GAP = 7600
const CONSTELLATION_MAX_ACTIVE = 3
const CONSTELLATION_FORM_MIN = 1.0
const CONSTELLATION_FORM_MAX = 1.8
const CONSTELLATION_HOLD_MIN = 2.2
const CONSTELLATION_HOLD_MAX = 4.5
const CONSTELLATION_FADE_MIN = 1.4
const CONSTELLATION_FADE_MAX = 2.2

// Normalized constellation star maps
const CONSTELLATION_PATTERNS = [
  {
    name: 'The Dipper',
    stars: [[0.05, 0.62], [0.28, 0.48], [0.49, 0.36], [0.69, 0.47], [0.73, 0.12], [0.91, 0.18], [0.98, 0.43]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]],
  },
  {
    name: 'The Crown',
    stars: [[0.04, 0.52], [0.25, 0.18], [0.48, 0.05], [0.72, 0.2], [0.96, 0.55]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
  {
    name: 'The Hunter',
    stars: [[0.12, 0.08], [0.82, 0.08], [0.5, 0.4], [0.34, 0.55], [0.5, 0.55], [0.66, 0.55], [0.22, 0.95], [0.78, 0.95]],
    lines: [[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [5, 2], [3, 6], [5, 7]],
  },
  {
    name: 'The Swan',
    stars: [[0.5, 0.02], [0.5, 0.98], [0.08, 0.5], [0.92, 0.5], [0.5, 0.35], [0.5, 0.67]],
    lines: [[0, 4], [4, 5], [5, 1], [2, 4], [4, 3]],
  },
  {
    name: 'The W',
    stars: [[0.03, 0.18], [0.27, 0.82], [0.5, 0.22], [0.74, 0.82], [0.97, 0.18]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
]

const STATIC_LEVEL = 0.6

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const rand = (min, max) => min + Math.random() * (max - min)

function heroLevel() {
  return clamp(1 - window.scrollY / (window.innerHeight * 0.85), 0, 1)
}

export function createNetwork(canvas, root) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return () => {}

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const isInteractive = window.matchMedia('(hover: hover) and (pointer: fine)').matches
  const lowPower = (navigator.hardwareConcurrency || 8) <= 4
  const config = isInteractive ? DESKTOP : TOUCH

  let width = 0
  let height = 0
  let dpr = 1
  let rafId = 0
  let lastTime = 0
  let resizeTimer = 0
  let level = heroLevel()
  let writtenLevel = -1

  const particles = []
  const pointer = { x: 0, y: 0, inside: false }
  const cursor = { x: 0, y: 0, alpha: 0, speed: 0, seen: false }

  let shootingStar = null
  let nextStarAt = 0

  const constellations = []
  const recentPatternNames = []
  let nextConstellationAt = 0

  // ---------- Particles ----------

  function createParticle() {
    const depth = Math.random()
    const angle = Math.random() * Math.PI * 2
    const speed = 0.04 + depth * 0.14

    return {
      x: rand(0, width),
      y: rand(0, height),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      ox: 0,
      oy: 0,
      stir: 0,
      depth,
      radius: 0.6 + depth * 1.3,
      alpha: 0.25 + depth * 0.45,
    }
  }

  function targetCount() {
    const byArea = (width * height) / config.areaPerParticle
    const count = clamp(byArea, 18, config.maxParticles) * (lowPower ? 0.7 : 1)
    return Math.round(count)
  }

  function syncParticleCount() {
    const target = targetCount()
    while (particles.length < target) particles.push(createParticle())
    if (particles.length > target) particles.length = target
  }

  // ---------- Sizing ----------

  function resize(force = false) {
    const newWidth = root.clientWidth || window.innerWidth
    const newHeight = root.clientHeight || window.innerHeight

    const heightOnlyJitter =
      !isInteractive && newWidth === width && Math.abs(newHeight - height) < 160

    if (!force && heightOnlyJitter) return
    if (!force && newWidth === width && newHeight === height) return

    width = newWidth
    height = newHeight
    dpr = Math.min(window.devicePixelRatio || 1, config.maxDpr)

    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    syncParticleCount()

    if (reducedMotion.matches) drawStatic()
  }

  function onResize() {
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(resize, 150)
  }

  // ---------- Per-frame update ----------

  function setLevel(value) {
    level = value

    if (Math.abs(level - writtenLevel) > 0.004) {
      root.style.setProperty('--ln-level', level.toFixed(3))
      writtenLevel = level
    }
  }

  function step(dt) {
    let pulse = 0

    if (isInteractive) {
      const ease = 1 - Math.pow(1 - CURSOR_EASE, dt)
      const prevX = cursor.x
      const prevY = cursor.y

      cursor.x += (pointer.x - cursor.x) * ease
      cursor.y += (pointer.y - cursor.y) * ease

      const moved = Math.hypot(cursor.x - prevX, cursor.y - prevY) / dt
      cursor.speed += (moved - cursor.speed) * 0.2

      cursor.alpha +=
        ((pointer.inside ? 1 : 0) - cursor.alpha) *
        (1 - Math.pow(0.92, dt))

      const movement = clamp(cursor.speed / 10, 0, 1)
      pulse = cursor.alpha * (
        STILL_CURSOR_PUSH + (1 - STILL_CURSOR_PUSH) * movement
      )
    }

    const decay = Math.pow(DISTURBANCE_DECAY, dt)
    const fade = Math.pow(CONNECTION_FADE, dt)
    const radiusSq = CURSOR_RADIUS * CURSOR_RADIUS
    const margin = 20

    for (const p of particles) {
      if (pulse > 0.01) {
        const dx = p.x - cursor.x
        const dy = p.y - cursor.y
        const distSq = dx * dx + dy * dy

        if (distSq < radiusSq && distSq > 1) {
          const dist = Math.sqrt(distSq)
          const falloff = 1 - dist / CURSOR_RADIUS
          const strength = falloff * falloff

          const push =
            strength *
            PUSH_STRENGTH *
            (0.4 + p.depth * 0.6) *
            pulse *
            dt

          const ux = dx / dist
          const uy = dy / dist

          p.ox += (ux - uy * PUSH_TWIST) * push
          p.oy += (uy + ux * PUSH_TWIST) * push

          const touched = strength * pulse
          if (touched > p.stir) {
            p.stir += (touched - p.stir) * (1 - Math.pow(0.75, dt))
          }
        }
      }

      p.ox *= decay
      p.oy *= decay
      p.stir *= fade

      p.x += (p.vx + p.ox) * dt
      p.y += (p.vy + p.oy) * dt

      if (p.x < -margin) p.x = width + margin
      else if (p.x > width + margin) p.x = -margin

      if (p.y < -margin) p.y = height + margin
      else if (p.y > height + margin) p.y = -margin
    }
  }

  // ---------- Shooting Star ----------

  function launchShootingStar(now) {
    const duration = rand(STAR_MIN_DURATION, STAR_MAX_DURATION)
    const direction = Math.random() < 0.5 ? 1 : -1
    const angle = rand(28, 48) * Math.PI / 180
    const distance = Math.hypot(width, height) * rand(0.48, 0.68)
    const speed = distance / duration

    const vx = Math.cos(angle) * speed * direction
    const vy = Math.sin(angle) * speed

    const startX = direction > 0
      ? rand(-STAR_MAX_LENGTH, width * 0.28)
      : rand(width * 0.72, width + STAR_MAX_LENGTH)

    const startY = rand(0, Math.max(1, height * 0.52))

    shootingStar = {
      x: startX,
      y: startY,
      vx,
      vy,
      elapsed: 0,
      duration,
      length: rand(STAR_MIN_LENGTH, STAR_MAX_LENGTH),
    }

    nextStarAt = now + rand(STAR_MIN_GAP, STAR_MAX_GAP)
  }

  function updateShootingStar(dt, now) {
    if (!shootingStar && now >= nextStarAt) {
      launchShootingStar(now)
    }

    if (!shootingStar) return

    const seconds = (dt * 16.667) / 1000

    shootingStar.elapsed += seconds
    shootingStar.x += shootingStar.vx * seconds
    shootingStar.y += shootingStar.vy * seconds

    if (shootingStar.elapsed >= shootingStar.duration) {
      shootingStar = null
    }
  }

  function drawShootingStar() {
    if (!shootingStar) return

    const star = shootingStar
    const progress = clamp(star.elapsed / star.duration, 0, 1)

    const fadeIn = clamp(progress / 0.12, 0, 1)
    const fadeOut = clamp((1 - progress) / 0.2, 0, 1)

    const alpha =
      STAR_STRENGTH * fadeIn * fadeOut * (0.55 + level * 0.45)

    const speed = Math.hypot(star.vx, star.vy)
    const tailX = star.x - (star.vx / speed) * star.length
    const tailY = star.y - (star.vy / speed) * star.length

    ctx.save()
    ctx.globalAlpha = alpha
    ctx.lineCap = 'round'

    const trail = ctx.createLinearGradient(tailX, tailY, star.x, star.y)

    trail.addColorStop(0, 'rgba(167, 139, 250, 0)')
    trail.addColorStop(0.68, 'rgba(167, 139, 250, 0.28)')
    trail.addColorStop(1, 'rgba(229, 217, 255, 0.95)')

    ctx.strokeStyle = trail
    ctx.lineWidth = 1.6
    ctx.shadowColor = 'rgba(167, 139, 250, 0.8)'
    ctx.shadowBlur = 8

    ctx.beginPath()
    ctx.moveTo(tailX, tailY)
    ctx.lineTo(star.x, star.y)
    ctx.stroke()

    // Small bright head.
    ctx.shadowBlur = 10
    ctx.fillStyle = 'rgba(244, 240, 250, 0.98)'

    ctx.beginPath()
    ctx.arc(star.x, star.y, 1.7, 0, Math.PI * 2)
    ctx.fill()

    // Tiny cross-shaped glint.
    ctx.globalAlpha *= 0.55
    ctx.lineWidth = 0.8

    ctx.beginPath()
    ctx.moveTo(star.x - 4, star.y)
    ctx.lineTo(star.x + 4, star.y)
    ctx.moveTo(star.x, star.y - 4)
    ctx.lineTo(star.x, star.y + 4)
    ctx.stroke()

    ctx.restore()
  }

  // ---------- Constellation Drift ----------

  function chooseConstellationPattern() {
    const activeNames = constellations.map(item => item.patternName)

    let available = CONSTELLATION_PATTERNS.filter(pattern =>
      !activeNames.includes(pattern.name) &&
      !recentPatternNames.includes(pattern.name)
    )

    // If every pattern is temporarily excluded, only avoid active patterns.
    if (available.length === 0) {
      available = CONSTELLATION_PATTERNS.filter(pattern =>
        !activeNames.includes(pattern.name)
      )
    }

    // Final fallback for unusual edge cases.
    if (available.length === 0) {
      available = CONSTELLATION_PATTERNS
    }

    const pattern = available[
      Math.floor(Math.random() * available.length)
    ]

    recentPatternNames.push(pattern.name)

    // Remember the last four patterns used.
    if (recentPatternNames.length > 4) {
      recentPatternNames.shift()
    }

    return pattern
  }

  function createConstellation() {
    const pattern = chooseConstellationPattern()

    const maxScale = Math.max(48, Math.min(width * 0.34, height * 0.24, 150))
    const scale = rand(Math.min(68, maxScale), maxScale)
    const rotation = rand(-0.28, 0.28)
    const cos = Math.cos(rotation)
    const sin = Math.sin(rotation)

    let centerX = width / 2
    let centerY = height / 2
    let bestDistance = -Infinity

    // Try several positions to keep constellations visually separated.
    for (let attempt = 0; attempt < 10; attempt++) {
      const candidateX = rand(
        scale * 0.62,
        Math.max(scale * 0.62, width - scale * 0.62)
      )

      const candidateY = rand(
        scale * 0.62,
        Math.max(scale * 0.62, height - scale * 0.62)
      )

      let nearestDistance = Infinity

      for (const active of constellations) {
        const distance = Math.hypot(
          candidateX - active.centerX,
          candidateY - active.centerY
        )

        nearestDistance = Math.min(nearestDistance, distance)
      }

      if (constellations.length === 0) {
        centerX = candidateX
        centerY = candidateY
        break
      }

      const minimumSpacing = (scale + scale) * 0.58

      if (nearestDistance > bestDistance) {
        bestDistance = nearestDistance
        centerX = candidateX
        centerY = candidateY
      }

      if (nearestDistance >= minimumSpacing) {
        centerX = candidateX
        centerY = candidateY
        break
      }
    }

    const stars = pattern.stars.map(([px, py]) => {
      const localX = (px - 0.5) * scale
      const localY = (py - 0.5) * scale

      return {
        x: centerX + localX * cos - localY * sin,
        y: centerY + localX * sin + localY * cos,
      }
    })

    return {
      patternName: pattern.name,
      centerX,
      centerY,
      scale,
      stars,
      lines: pattern.lines,
      elapsed: 0,
      formDuration: rand(CONSTELLATION_FORM_MIN, CONSTELLATION_FORM_MAX),
      holdDuration: rand(CONSTELLATION_HOLD_MIN, CONSTELLATION_HOLD_MAX),
      fadeDuration: rand(CONSTELLATION_FADE_MIN, CONSTELLATION_FADE_MAX),
      rotation,
      twinkle: rand(0, Math.PI * 2),
    }
  }

  function launchConstellation(now) {
    if (constellations.length < CONSTELLATION_MAX_ACTIVE) {
      constellations.push(createConstellation())
    }

    // Each constellation gets its own start time.
    nextConstellationAt = now + rand(
      CONSTELLATION_MIN_GAP,
      CONSTELLATION_MAX_GAP
    )
  }

  function updateConstellations(dt, now) {
    if (now >= nextConstellationAt) {
      launchConstellation(now)
    }

    const seconds = (dt * 16.667) / 1000

    for (let i = constellations.length - 1; i >= 0; i--) {
      const item = constellations[i]
      item.elapsed += seconds

      const lifetime =
        item.formDuration + item.holdDuration + item.fadeDuration

      if (item.elapsed >= lifetime) {
        constellations.splice(i, 1)
      }
    }
  }

  function drawConstellations() {
    for (const item of constellations) {
      const { elapsed, formDuration, holdDuration, fadeDuration } = item
      const lifetime = formDuration + holdDuration + fadeDuration

      const formProgress = clamp(elapsed / formDuration, 0, 1)
      const fadeProgress = clamp(
        (lifetime - elapsed) / fadeDuration,
        0,
        1
      )

      const fadeIn = clamp(elapsed / 0.35, 0, 1)
      const alpha = Math.min(fadeIn, fadeProgress) * (0.48 + level * 0.42)
      const lineProgress = formProgress * item.lines.length

      ctx.save()
      ctx.globalAlpha = alpha
      ctx.lineWidth = 1
      ctx.lineCap = 'round'
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.72)'
      ctx.shadowColor = 'rgba(167, 139, 250, 0.55)'
      ctx.shadowBlur = 5

      // Draw each connection progressively.
      item.lines.forEach(([fromIndex, toIndex], index) => {
        const progress = clamp(lineProgress - index, 0, 1)
        if (progress <= 0) return

        const from = item.stars[fromIndex]
        const to = item.stars[toIndex]
        const endX = from.x + (to.x - from.x) * progress
        const endY = from.y + (to.y - from.y) * progress

        ctx.beginPath()
        ctx.moveTo(from.x, from.y)
        ctx.lineTo(endX, endY)
        ctx.stroke()
      })

      // Stars brighten as their connecting lines reach them.
      item.stars.forEach((star, index) => {
        const connected = item.lines.some(
          ([, toIndex], lineIndex) =>
            toIndex === index && lineProgress > lineIndex
        )

        const firstStar = index === item.lines[0][0]
        if (!connected && !firstStar) return

        const twinkle = 0.82 + Math.sin(
          elapsed * 3 + item.twinkle + index
        ) * 0.18

        ctx.globalAlpha = alpha * twinkle
        ctx.fillStyle = 'rgba(229, 217, 255, 0.98)'
        ctx.shadowBlur = 8

        ctx.beginPath()
        ctx.arc(star.x, star.y, 1.5, 0, Math.PI * 2)
        ctx.fill()
      })

      ctx.restore()
    }
  }

  // ---------- Drawing ----------

  function draw() {
    ctx.clearRect(0, 0, width, height)

    const link = config.linkDistance
    const linkSq = link * link
    const lineScale = 0.5 + 0.5 * level

    ctx.lineWidth = 1

    for (let i = 0; i < particles.length; i++) {
      const a = particles[i]

      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j]
        const dx = a.x - b.x
        const dy = a.y - b.y
        const distSq = dx * dx + dy * dy

        if (distSq > linkSq) continue

        const t = 1 - Math.sqrt(distSq) / link

        let alpha =
          t * t * 0.16 * lineScale *
          (0.5 + (a.depth + b.depth) * 0.25)

        alpha *= 1 + CONNECTION_BRIGHTNESS * a.stir * b.stir * 4

        ctx.strokeStyle =
          `rgba(167, 139, 250, ${Math.min(alpha, 0.4).toFixed(3)})`

        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }
    }

    const dotScale = 0.65 + 0.35 * level

    for (const p of particles) {
      const rgb = p.depth > 0.75 ? '229, 217, 255' : '167, 139, 250'

      ctx.fillStyle = `rgba(${rgb}, ${(p.alpha * dotScale).toFixed(3)})`

      ctx.beginPath()
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
      ctx.fill()
    }

    drawConstellations()
    drawShootingStar()
  }

  // ---------- Reduced Motion ----------

  function drawStatic() {
    for (const p of particles) p.stir = 0
    setLevel(STATIC_LEVEL)
    draw()
  }

  // ---------- Animation Loop ----------

  function frame(now) {
    rafId = requestAnimationFrame(frame)

    if (!lastTime) {
      lastTime = now
      return
    }

    const elapsed = now - lastTime
    if (elapsed < config.minFrameMs) return

    lastTime = now

    const dt = clamp(elapsed / 16.667, 0.2, 3)

    const target = heroLevel()
    setLevel(level + (target - level) * (1 - Math.pow(0.92, dt)))

    step(dt)
    updateShootingStar(dt, now)
    updateConstellations(dt, now)
    draw()
  }

  function start() {
    if (rafId || reducedMotion.matches || document.hidden) return

    lastTime = 0
    rafId = requestAnimationFrame(frame)
  }

  function stop() {
    cancelAnimationFrame(rafId)
    rafId = 0
  }

  // ---------- Events ----------

  function onPointerMove(event) {
    if (event.pointerType && event.pointerType !== 'mouse') return

    pointer.x = event.clientX
    pointer.y = event.clientY
    pointer.inside = true

    if (!cursor.seen) {
      cursor.x = pointer.x
      cursor.y = pointer.y
      cursor.seen = true
    }
  }

  function onPointerLeave() {
    pointer.inside = false
  }

  function onVisibilityChange() {
    if (document.hidden) stop()
    else start()
  }

  function onMotionPreferenceChange() {
    if (reducedMotion.matches) {
      stop()
      drawStatic()
    } else {
      setLevel(heroLevel())
      start()
    }
  }

  // ---------- Start ----------

  resize(true)

  const initialNow = performance.now()
  nextStarAt = initialNow + rand(STAR_MIN_GAP, STAR_MAX_GAP)
  nextConstellationAt = initialNow + rand(5000, 11000)

  root.style.setProperty('--ln-level', level.toFixed(3))
  writtenLevel = level

  window.addEventListener('resize', onResize)
  document.addEventListener('visibilitychange', onVisibilityChange)
  reducedMotion.addEventListener('change', onMotionPreferenceChange)

  if (isInteractive) {
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.documentElement.addEventListener('mouseleave', onPointerLeave)
    window.addEventListener('blur', onPointerLeave)
  }

  if (reducedMotion.matches) drawStatic()
  else start()

  // ---------- Cleanup ----------

  return function destroy() {
    stop()
    clearTimeout(resizeTimer)

    window.removeEventListener('resize', onResize)
    document.removeEventListener('visibilitychange', onVisibilityChange)
    reducedMotion.removeEventListener('change', onMotionPreferenceChange)

    window.removeEventListener('pointermove', onPointerMove)
    document.documentElement.removeEventListener('mouseleave', onPointerLeave)
    window.removeEventListener('blur', onPointerLeave)

    root.style.removeProperty('--ln-level')
  }
}
