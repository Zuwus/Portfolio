import Wordmark from './Wordmark.jsx'
import Reveal from './Reveal.jsx'
import './About.css'

// Profile facts live in an array (data), separate from the markup (layout).
// To change a fact later, edit this array. The JSX below does not need to change.
// A detail has either `value` (plain text) or `items` (a list shown as tags).
const PROFILE_DETAILS = [
  { label: 'Current role', value: 'IT Student' },
  { label: 'Career direction', value: 'Cloud Engineer' },
  {
    label: 'Interests',
    items: ['Cloud Computing', 'Software Development', 'AI & Automation'],
  },
  { label: 'Creator personality', value: 'Curious and experimental' },
]

// About = who I am. Left column: heading. Right column: story + quick facts.
// <Reveal> fades each piece in as it scrolls into view (see Reveal.jsx).
// `delay` staggers pieces that appear together, a little later each time.
function About() {
  return (
    <section id="about" className="about" aria-labelledby="about-title">
      <div className="about__inner container">
        {/* The header itself stays untouched (it is sticky on desktop);
            only the text inside it is revealed. */}
        <header className="about__header">
          <Reveal as="h2" id="about-title" className="about__title">
            The Person Behind <Wordmark />
          </Reveal>
          <Reveal as="p" className="about__tagline" delay={120}>
            Curiosity is where it begins.
          </Reveal>
        </header>

        <div className="about__body">
          <Reveal as="p" className="about__lead">
            I'm Zeus Angelo Gavira, an IT student fascinated by the possibilities
            of technology.
          </Reveal>

          <Reveal as="p" delay={100}>
            I enjoy exploring ideas, experimenting with new tools, and turning
            curiosity into projects. I'm especially interested in cloud computing,
            software development, and AI automation.
          </Reveal>

          <Reveal as="p" delay={200}>
            My goal is to keep learning and growing toward a career in Cloud
            Engineering.
          </Reveal>

          {/* <dl> = description list: the correct HTML for label/value pairs */}
          <dl className="about__details">
            {PROFILE_DETAILS.map((detail, index) => (
              <Reveal
                key={detail.label}
                className="about__detail"
                // Rows slide in from alternating sides: even rows from the left,
                // odd rows from the right, each a little after the previous one.
                variant={index % 2 === 0 ? 'left' : 'right'}
                delay={index * 80}
              >
                <dt>{detail.label}</dt>
                <dd>
                  {/* Conditional rendering: show tags if `items` exists, otherwise text */}
                  {detail.items ? (
                    <ul className="about__tags">
                      {detail.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    detail.value
                  )}
                </dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}

export default About
