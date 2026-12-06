import Reveal from './Reveal.jsx'
import './Skills.css'

const SKILL_CATEGORIES = [
  {
    id: 'programming',
    title: 'Programming',
    skills: [
      { name: 'Java' },
      { name: 'C++' },
      { name: 'Python' },
      { name: 'Lua' },
    ],
  },
  {
    id: 'web-development',
    title: 'Web Development',
    skills: [
      { name: 'HTML' },
      { name: 'CSS' },
      { name: 'React' },
    ],
  },
  {
    id: 'tools',
    title: 'Tools',
    skills: [
      { name: 'Git' },
      { name: 'GitHub' },
      { name: 'VS Code' },
    ],
  },
  {
    id: 'technologies',
    title: 'Technologies',
    skills: [
      { name: 'SQLite' },
      { name: 'Streamlit' },
      { name: 'Vite' },
      { name: 'TypeScript' },
      { name: 'Tauri' },
      { name: 'Tailwind CSS' },
    ],
  },
]

function Skills() {
  return (
    <section id="skills" className="skills" aria-labelledby="skills-title">
      <div className="skills__inner container">
        <header className="skills__header">
          <Reveal as="h2" id="skills-title" className="skills__title">
            The Tools Behind the Ideas
          </Reveal>

          <Reveal as="p" className="skills__subtitle" delay={120}>
            A growing toolkit, built through curiosity and hands-on experience.
          </Reveal>
        </header>

        <div className="skills__grid">
          {SKILL_CATEGORIES.map((category, index) => (
            <Reveal key={category.id} delay={(index % 2) * 120}>
              <article
                className="skills__panel"
                aria-labelledby={`skills-${category.id}`}
              >
                <h3
                  id={`skills-${category.id}`}
                  className="skills__category"
                >
                  {category.title}
                </h3>

                <ul className="skills__tags">
                  {category.skills.map((skill) => (
                    <li className="skills__tag" key={skill.name}>
                      <span className="skills__name">{skill.name}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Skills