import './Wordmark.css'

// The zoWos brand name as pure typography (no logo image).
// `size` is a prop: the parent decides how big it is, e.g. <Wordmark size="lg" />.
function Wordmark({ size = 'md', soundtrackControl = false, playing = false, unavailable = false, onToggleSoundtrack }) {
  if (soundtrackControl) {
    const label = unavailable
      ? 'Soundtrack unavailable'
      : playing
        ? 'Pause soundtrack'
        : 'Play soundtrack'

    return (
      <span className={`wordmark wordmark--${size} wordmark--interactive`}>
        <a className="wordmark__home" href="#home" aria-label="zoWos, back to top">zo</a>
        <button
          type="button"
          className="wordmark__w wordmark__control"
          aria-label={label}
          aria-pressed={playing}
          aria-disabled={unavailable || undefined}
          onClick={(event) => {
            event.stopPropagation()
            onToggleSoundtrack()
          }}
        >W</button>
        <a className="wordmark__home" href="#home" aria-hidden="true" tabIndex={-1}>os</a>
      </span>
    )
  }

  return (
    <span className={`wordmark wordmark--${size}`}>
      zo<span className="wordmark__w">W</span>os
    </span>
  )
}

export default Wordmark
