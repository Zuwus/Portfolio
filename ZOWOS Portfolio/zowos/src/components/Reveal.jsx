import useReveal from './useReveal.js'
import './Reveal.css'

// Reveal = a wrapper that fades its children in when they scroll into view.
// All the animation logic lives here (and in useReveal), so the sections only
// have to say WHAT should be revealed, not HOW.
//
// Props:
//   as       which HTML tag to render ('div' by default; use 'h2', 'p', 'li', ...)
//   variant  'up' (default) | 'left' | 'right' | 'fade' | 'cinematic'
//   delay    milliseconds to wait before starting (used to stagger siblings)
//
// Any other prop (id, className, aria-*) is passed through to the element.
//
// RULE: do not put <Reveal> directly on an element that has its own hover
// transform/transition (cards, buttons). Wrap that element in a <Reveal> instead,
// so the two animations never fight over the same `transform`.
function Reveal({
  as: Tag = 'div',
  variant = 'up',
  delay = 0,
  className = '',
  style,
  children,
  ...rest
}) {
  const [ref, isVisible] = useReveal()

  const classes = ['reveal', `reveal--${variant}`, isVisible && 'is-visible', className]
    .filter(Boolean)
    .join(' ')

  return (
    <Tag
      ref={ref}
      className={classes}
      // The delay is handed to the CSS as a custom property (a CSS variable).
      style={{ ...style, '--reveal-delay': `${delay}ms` }}
      {...rest}
    >
      {children}
    </Tag>
  )
}

export default Reveal
