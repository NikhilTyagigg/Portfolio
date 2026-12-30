import { useState } from 'react'
import { FiArrowUpRight, FiGithub } from 'react-icons/fi'

const projects = [
  {
    title: 'Razorpay Clone',
    category: 'Full Stack',
    description: 'A payment gateway-inspired full stack application with secure transactions, wallet flows, and dashboard monitoring.',
    stack: ['Java', 'Spring Boot', 'React', 'MongoDB'],
    github: '#',
    demo: '#'
  },
  {
    title: 'Banking Application',
    category: 'Java',
    description: 'A banking system featuring user authentication, account management, transfers, and secure transactional records.',
    stack: ['Java', 'Spring Boot', 'SQL'],
    github: '#',
    demo: '#'
  },
  {
    title: 'Spending Tracker',
    category: 'React',
    description: 'A personal finance app that tracks budgets, recurring costs, savings, and spending patterns with rich analytics.',
    stack: ['React', 'MongoDB', 'Node.js'],
    github: '#',
    demo: '#'
  },
  {
    title: 'Library Management System',
    category: 'Full Stack',
    description: 'A digital library that manages books, issuance history, user records, and membership workflows.',
    stack: ['Java', 'Spring Boot', 'React'],
    github: '#',
    demo: '#'
  },
  {
    title: 'Blockchain Data Marketplace',
    category: 'Java',
    description: 'A blockchain-backed marketplace concept for secure data exchange, tokenized access, and transaction visibility.',
    stack: ['Java', 'Spring Boot', 'BigQuery', 'Docker'],
    github: '#',
    demo: '#'
  },
  {
    title: 'American Express Projects',
    category: 'Spring Boot',
    description: 'Enterprise-like backend improvements and financial feature work focused on performance, reliability, and maintainability.',
    stack: ['Java', 'Spring Boot', 'SQL', 'Kubernetes'],
    github: '#',
    demo: '#'
  }
]

const filters = ['All', 'Java', 'Spring Boot', 'React', 'Full Stack']

function ProjectsPage() {
  const [activeFilter, setActiveFilter] = useState('All')
  const visibleProjects = activeFilter === 'All'
    ? projects
    : projects.filter((project) => project.category === activeFilter || project.stack.includes(activeFilter))

  return (
    <div className="space-y-8 py-8">
      <div className="text-center">
        <p className="page-eyebrow">Projects</p>
        <h2 className="mt-4 text-4xl font-bold tracking-tight text-slate-950">Selected work</h2>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {filters.map((filter) => (
          <button
            key={filter}
            type="button"
            aria-pressed={activeFilter === filter}
            onClick={() => setActiveFilter(filter)}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
              activeFilter === filter
                ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-700'
            }`}
          >
            {filter}
          </button>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {visibleProjects.map((project, index) => (
          <article key={project.title} className="project-card soft-card overflow-hidden rounded-3xl">
            <div className={`project-preview h-48 p-6 ${
              index % 3 === 0
                ? 'bg-gradient-to-br from-blue-100 via-indigo-50 to-white'
                : index % 3 === 1
                  ? 'bg-gradient-to-br from-violet-100 via-slate-50 to-white'
                  : 'bg-gradient-to-br from-sky-100 via-blue-50 to-white'
            }`}>
              <div className="flex h-full items-end justify-between">
                <div>
                  <div className="inline-flex rounded-full border border-white/80 bg-white/70 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.15em] text-blue-700 shadow-sm">{project.category}</div>
                  <h3 className="mt-3 text-2xl font-bold text-slate-900">{project.title}</h3>
                </div>
              </div>
            </div>
            <div className="p-6">
              <p className="text-slate-600">{project.description}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {project.stack.map((item) => (
                  <span key={item} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{item}</span>
                ))}
              </div>
              <div className="mt-5 flex gap-3">
                {project.github !== '#' ? (
                  <a href={project.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-blue-700"><FiGithub /> GitHub</a>
                ) : (
                  <span className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-full bg-blue-600/60 px-3.5 py-2 text-sm font-medium text-white/90" aria-label="GitHub link unavailable"><FiGithub /> GitHub</span>
                )}
                {project.demo !== '#' ? (
                  <a href={project.demo} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-blue-300 hover:text-blue-700">Live Demo <FiArrowUpRight /></a>
                ) : (
                  <span className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-400" aria-label="Live demo unavailable">Live Demo <FiArrowUpRight /></span>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

export default ProjectsPage
