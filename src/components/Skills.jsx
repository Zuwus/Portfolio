import Reveal from './Reveal.jsx'
import './Skills.css'

const SKILL_CATEGORIES = [
  {
    id: 'programming',
    title: 'Programming',
    skills: ['Java', 'C++', 'JavaScript', 'Python', 'TypeScript', 'Rust'],
  },
  {
    id: 'web-development',
    title: 'Web Development',
    skills: ['HTML', 'CSS', 'React'],
  },
  {
    id: 'tools',
    title: 'Tools',
    skills: ['Git', 'GitHub', 'VS Code', 'Supabase', 'Ollama', 'Cloudfare'],
  },
  {
    id: 'technologies',
    title: 'Technologies',
    skills: [
      'SQLite',
      'Supabase',
      'Streamlit',
      'Vite',
      'TypeScript',
      'Tauri',
      'Tailwind CSS',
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
                    <li className="skills__tag" key={skill}>
                      <span className="skills__name">{skill}</span>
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