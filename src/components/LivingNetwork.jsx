import { useEffect, useRef } from 'react'
import { createNetwork } from './networkEngine.js'
import './LivingNetwork.css'

// LivingNetwork = the animated background for the whole page.
// React's only job here is "start it on mount, stop it on unmount".
// The animation itself runs outside React (canvas + requestAnimationFrame),
// so there are no state updates while it plays.
function LivingNetwork() {
  const rootRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    // createNetwork returns its own cleanup function, which React calls on unmount.
    return createNetwork(canvasRef.current, rootRef.current)
  }, [])

  return (
    // aria-hidden: purely decorative, so screen readers skip it entirely.
    <div ref={rootRef} className="living-network" aria-hidden="true">
      <div className="living-network__glow" />
      <canvas ref={canvasRef} className="living-network__canvas" />
    </div>
  )
}

export default LivingNetwork
