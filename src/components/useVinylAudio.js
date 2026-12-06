import { useCallback, useEffect, useRef, useState } from 'react'

// One media element is shared by the navbar, record controls and visual engine.
// Playback only starts from toggle(), which is called by a user interaction.
export function useVinylAudio(src, { loop = true } = {}) {
  const [status, setStatus] = useState('idle')
  const [playing, setPlaying] = useState(false)
  const [playbackError, setPlaybackError] = useState('')

  const audioRef = useRef(null)
  const graphRef = useRef(null) // { ctx, source, analyser, data } or { failed: true }
  const statusRef = useRef('idle')

  const flagUnavailable = useCallback((reason) => {
    const audioError = audioRef.current?.error
    const detail = audioError
      ? `MediaError ${audioError.code}: ${audioError.message || 'The browser could not load or decode the track.'}`
      : reason?.message || 'The browser could not load or decode the track.'
    const message = `Soundtrack unavailable: ${detail}`

    statusRef.current = 'unavailable'
    setStatus('unavailable')
    setPlaying(false)
    setPlaybackError(message)
    console.error(`[zoWos vinyl] ${message} Source: ${src}`, reason || audioError || '')
  }, [src])

  useEffect(() => {
    statusRef.current = 'loading'
    setStatus('loading')
    setPlaybackError('')

    if (!src) {
      flagUnavailable(new Error('No audio source is configured.'))
      return undefined
    }

    const audio = new Audio()
    audio.preload = 'metadata'
    audio.loop = loop
    audioRef.current = audio

    const onReady = () => {
      if (statusRef.current === 'unavailable' || statusRef.current === 'playing') return
      statusRef.current = 'ready'
      setStatus('ready')
    }
    const onPlayRequest = () => {
      if (statusRef.current === 'unavailable') return
      statusRef.current = 'loading'
      setStatus('loading')
    }
    const onPlaying = () => {
      statusRef.current = 'playing'
      setStatus('playing')
      setPlaying(true)
      setPlaybackError('')
    }
    const onPause = () => {
      setPlaying(false)
      if (!['unavailable', 'blocked', 'error'].includes(statusRef.current)) {
        statusRef.current = 'paused'
        setStatus('paused')
      }
    }
    const onWaiting = () => {
      setPlaying(false)
      if (statusRef.current !== 'unavailable') {
        statusRef.current = 'loading'
        setStatus('loading')
      }
    }
    const onError = () => {
      // Strict Mode can dispose an element while its media request is still
      // settling. Ignore events from that old element instead of applying its
      // error to the currently active soundtrack.
      if (audioRef.current !== audio) return
      flagUnavailable(audio.error || new Error('The soundtrack request failed.'))
    }

    audio.addEventListener('loadedmetadata', onReady)
    audio.addEventListener('canplay', onReady)
    audio.addEventListener('play', onPlayRequest)
    audio.addEventListener('playing', onPlaying)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('waiting', onWaiting)
    audio.addEventListener('ended', onPause)
    audio.addEventListener('error', onError)
    // Assigning src starts resource selection. Calling load() here would
    // immediately restart that request and can race with effect cleanup.
    audio.src = src

    return () => {
      audio.removeEventListener('loadedmetadata', onReady)
      audio.removeEventListener('canplay', onReady)
      audio.removeEventListener('play', onPlayRequest)
      audio.removeEventListener('playing', onPlaying)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('waiting', onWaiting)
      audio.removeEventListener('ended', onPause)
      audio.removeEventListener('error', onError)

      audio.pause()
      audio.removeAttribute('src')

      const graph = graphRef.current
      graphRef.current = null
      if (graph?.ctx) {
        try {
          graph.source.disconnect()
          graph.analyser.disconnect()
        } catch {
          // The graph may already have been disconnected by the browser.
        }
        graph.ctx.close().catch(() => {})
      }
      audioRef.current = null
    }
  }, [src, loop, flagUnavailable])

  // Build the analyser lazily in response to a user gesture. A missing analyser
  // only disables audio-reactive data; ordinary media playback still proceeds.
  const ensureGraph = useCallback(() => {
    if (graphRef.current) return graphRef.current

    const audio = audioRef.current
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!audio) return null

    if (!AudioContextClass) {
      graphRef.current = { failed: true }
      console.warn('[zoWos vinyl] Web Audio is unavailable; playing the track without audio-reactive analysis.')
      return graphRef.current
    }

    let sameOrigin = false
    try {
      sameOrigin = new URL(audio.src, window.location.href).origin === window.location.origin
    } catch {
      sameOrigin = false
    }

    if (!sameOrigin) {
      graphRef.current = { failed: true }
      console.warn('[zoWos vinyl] The soundtrack is cross-origin; playing without audio-reactive analysis.')
      return graphRef.current
    }

    let ctx
    let source
    try {
      ctx = new AudioContextClass()
      source = ctx.createMediaElementSource(audio)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.8
      source.connect(analyser)
      analyser.connect(ctx.destination)
      graphRef.current = { ctx, source, analyser, data: new Uint8Array(analyser.frequencyBinCount) }
    } catch (error) {
      if (ctx && source) {
        try {
          source.disconnect()
          source.connect(ctx.destination)
          graphRef.current = { ctx, source, failed: true }
        } catch {
          ctx.close().catch(() => {})
          graphRef.current = { failed: true }
        }
      } else {
        if (ctx) ctx.close().catch(() => {})
        graphRef.current = { failed: true }
      }
      console.warn('[zoWos vinyl] Audio analysis could not be initialized; playing without reactive data.', error)
    }

    return graphRef.current
  }, [])

  const toggle = useCallback(async ({ fromStart = false } = {}) => {
    const audio = audioRef.current
    if (!audio || statusRef.current === 'unavailable') return

    if (!audio.paused && !fromStart) {
      audio.pause()
      setPlaybackError('')
      return
    }

    if (fromStart) {
      try {
        audio.currentTime = 0
      } catch {
        // A not-yet-loaded media element is already at its initial position.
      }
    }

    const graph = ensureGraph()
    // Start both browser operations in the click's user-activation turn. If the
    // analyser cannot resume, audio.play() is still attempted and its result is
    // reported independently.
    let resumePromise
    try {
      resumePromise = graph?.ctx?.state === 'suspended'
        ? graph.ctx.resume()
        : Promise.resolve()
    } catch (error) {
      resumePromise = Promise.reject(error)
    }

    let playPromise
    try {
      playPromise = audio.play()
    } catch (error) {
      playPromise = Promise.reject(error)
    }

    const [resumeResult, playResult] = await Promise.allSettled([resumePromise, playPromise])

    // The effect may have replaced or disposed this element while either
    // browser promise was pending.
    if (audioRef.current !== audio) return

    if (playResult.status === 'rejected') {
      const error = playResult.reason
      if (error?.name === 'NotSupportedError') {
        flagUnavailable(error)
      } else if (error?.name === 'AbortError') {
        statusRef.current = 'paused'
        setStatus('paused')
        setPlaying(false)
      } else {
        const reason = error?.name || 'UnknownError'
        const message = error?.name === 'NotAllowedError'
          ? 'The browser blocked playback. Click play again or check site audio permissions.'
          : `Playback failed (${reason}). See the browser console for details.`
        statusRef.current = error?.name === 'NotAllowedError' ? 'blocked' : 'error'
        setStatus(statusRef.current)
        setPlaying(false)
        setPlaybackError(message)
        console.error(`[zoWos vinyl] audio.play() failed (${reason}). Source: ${src}`, error)
      }
      return
    }

    if (resumeResult.status === 'rejected') {
      console.warn('[zoWos vinyl] AudioContext.resume() was rejected.', resumeResult.reason)
      if (graph?.ctx) {
        audio.pause()
        const message = 'Audio output could not start. Check the browser audio settings, then try again.'
        statusRef.current = 'blocked'
        setStatus('blocked')
        setPlaying(false)
        setPlaybackError(message)
        return
      }
    }

    if (graph?.ctx && graph.ctx.state !== 'running') {
      audio.pause()
      const message = 'Audio output is suspended by the browser. Try the play control again.'
      statusRef.current = 'blocked'
      setStatus('blocked')
      setPlaying(false)
      setPlaybackError(message)
      console.error(`[zoWos vinyl] audio.play() resolved but AudioContext stayed ${graph.ctx.state}. Source: ${src}`)
    }
  }, [ensureGraph, flagUnavailable, src])

  const playFromStart = useCallback(() => toggle({ fromStart: true }), [toggle])

  const getSpectrum = useCallback(() => {
    const graph = graphRef.current
    if (!graph?.analyser || graph.ctx.state !== 'running') return null
    graph.analyser.getByteFrequencyData(graph.data)
    return graph.data
  }, [])

  return { status, playing, playbackError, toggle, playFromStart, getSpectrum }
}
