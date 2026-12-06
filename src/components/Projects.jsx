
import { ExternalLink } from 'lucide-react'
import Reveal from './Reveal.jsx'
import './Projects.css'

const PROJECTS = [
  {
    id: 'nexus',
    name: 'NEXUS',
    description:
      'A personal software platform designed to bring devices, files, and digital tools together into one cohesive environment.',
    technologies: ['React 19', 'TypeScript', 'Vite', 'Tauri 2', 'Tailwind CSS 4'],
    status: { label: 'In Development', tone: 'building' },
    links: [
      { label: 'GitHub', href: 'https://github.com/Zuwus/NEXUS' },
    ],
    screenshot: {
      label: 'NEXUS: main application screen',
      src: '/images/NEXUS.png',
      alt: 'NEXUS desktop workspace overview',
    },
  },
  {
    id: 'miko',
    name: 'Miko',
    description:
      'A local-first AI companion built with Python, featuring a terminal interface and Streamlit interface, SQLite-based storage, sessions, and workspace functionality.',
    note: 'Its AI features depend on a local Ollama installation and model.',
    technologies: ['Python', 'Streamlit', 'SQLite', 'Ollama', 'PyYAML'],
    status: { label: 'Prototype / In Development', tone: 'building' },
    links: [
      { label: 'GitHub', href: 'https://github.com/Zuwus/Miko.Ai' },
    ],
    screenshot: {
      label: 'Miko: application screenshot',
      src: '/images/Miko.ai.png',
      alt: 'Miko Streamlit chat and workspace',
    },
  },
  {
    id: 'student-dashboard',
    name: 'Student Dashboard',
    description:
      'A React-based course management application that lets students add, search, complete, and delete courses while tracking dashboard statistics.',
    technologies: ['React', 'JavaScript', 'Vite', 'CSS', 'localStorage'],
    status: { label: 'Completed', tone: 'completed' },
    links: [
      {
        label: 'Live Demo',
        href: 'https://student-dashboard-zoxos.vercel.app/',
        primary: true,
      },
      {
        label: 'GitHub',
        href: 'https://github.com/Zuwus/ADV101-React-Activity',
      },
    ],
    screenshot: {
      label: 'Student Dashboard: application screenshot',
      src: '/images/Student%20Dashboard.png',
      alt: 'Student academic dashboard',
    },
  },
  {
    id: 'caelum',
    name: 'CAELUM',
    description:
      'An anonymous Freedom Wall where thoughts become floating balloons in a peaceful digital sky, allowing people to share and discover messages.',
    technologies: ['React', 'JavaScript', 'Vite', 'Supabase', 'CSS'],
    status: { label: 'Live Project', tone: 'completed' },
    links: [
      {
        label: 'Live Demo',
        href: 'https://caelumsg.vercel.app/',
        primary: true,
      },
      {
        label: 'GitHub',
        href: 'https://github.com/Zuwus/CAELUM',
      },
    ],
    screenshot: {
      label: 'CAELUM: Freedom Wall application',
      src: '/images/CAELUM.png',
      alt: 'CAELUM Freedom Wall starry sky',
    },
  },
]

function ScreenshotSlot({ shot }) {
  if (shot.src) {
    return (
      <img
        className="project__shot"
        src={shot.src}
        alt={shot.alt}
        loading="lazy"
      />
    )
  }

  return (
    <div className="project__shot project__shot--placeholder">
      <span className="project__placeholder-tag">
        Screenshot placeholder
      </span>
      <span>{shot.label}</span>
    </div>
  )
}

function ProjectCard({ project }) {
  return (
    <article
      className="project project--card"
      aria-labelledby={`project-${project.id}`}
    >
      <ScreenshotSlot shot={project.screenshot} />

      <div className="project__details">
        <div className="project__meta">
          <span
            className="project__status"
            data-tone={project.status.tone}
          >
            {project.status.label}
          </span>
        </div>

        <h3
          id={`project-${project.id}`}
          className="project__name"
        >
          {project.name}
        </h3>

        <p className="project__description">
          {project.description}
        </p>

        {project.note && (
          <p className="project__note">{project.note}</p>
        )}

        <ul className="project__tags" aria-label="Technologies">
          {project.technologies.map((tech) => (
            <li key={tech}>{tech}</li>
          ))}
        </ul>

        <div className="project__links">
          {project.links.map((link) => (
            <a
              key={link.href}
              className={`project__link ${
                link.primary ? 'project__link--primary' : ''
              }`}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${link.label} for ${project.name}, opens in a new tab`}
            >
              {link.label}
              <ExternalLink size={16} aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>
    </article>
  )
}

function Projects() {
  return (
    <section
      id="projects"
      className="projects"
      aria-labelledby="projects-title"
    >
      <div className="projects__inner container">
        <header className="projects__header">
          <Reveal as="h2" id="projects-title" className="projects__title">
            Ideas Turned Into Projects
          </Reveal>

          <Reveal as="p" className="projects__subtitle" delay={120}>
            Work in progress and finished builds, each shown honestly at the stage it's in.
          </Reveal>
        </header>

        <div className="projects__grid">
          {PROJECTS.map((project, index) => (
            <Reveal key={project.id} delay={index * 100}>
              <ProjectCard project={project} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Projects
