import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import axios from 'axios'
import { FiMenu, FiX } from 'react-icons/fi'
import { portfolioBuilderEnabled } from '../lib/portfolioBuilder'

const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
let visitorCountRequest

const navItems = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Education', to: '/education' },
  { label: 'Experience', to: '/experience' },
  { label: 'Skills', to: '/skills' },
  { label: 'Projects', to: '/projects' },
  { label: 'Resume', to: '/resume' },
  { label: 'GitHub', to: '/github' },
  { label: 'Contact', to: '/contact' },
  { label: 'Admin', to: '/admin' }
]

function Header() {
  const [isOpen, setIsOpen] = useState(false)
  const [visitorCount, setVisitorCount] = useState(null)

  useEffect(() => {
    const loadVisitorCount = () => {
      if (visitorCountRequest) return visitorCountRequest

      const hasVisited = sessionStorage.getItem('portfolio-visitor-recorded')
      const isNewVisitor = !hasVisited

      if (isNewVisitor) sessionStorage.setItem('portfolio-visitor-recorded', 'true')

      visitorCountRequest = (isNewVisitor
        ? axios.post(`${apiBase}/analytics/visitor`)
        : axios.get(`${apiBase}/analytics/visitor-count`)
      ).then((response) => response.data.visits)
        .catch((error) => {
          visitorCountRequest = null
          if (isNewVisitor) sessionStorage.removeItem('portfolio-visitor-recorded')
          throw error
        })

      return visitorCountRequest
    }

    loadVisitorCount()
      .then(setVisitorCount)
      .catch((error) => console.error('Unable to load visitor count:', error))
  }, [])

  return (
    <header className="site-header">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-3" aria-label="Nikhil Tyagi home">
          <div className="brand-mark">NT</div>
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.18em] text-slate-900">Nikhil Tyagi</div>
            <div className="text-[0.65rem] font-medium tracking-wide text-slate-500">Software Engineer</div>
          </div>
        </Link>

        <nav className="hidden items-center gap-2 lg:flex" aria-label="Primary navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `nav-link text-xs font-medium transition ${isActive ? 'text-blue-600' : 'text-slate-600 hover:text-slate-900'}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          <div
            className="visitor-pill"
            aria-label={visitorCount === null ? 'Visitor count loading' : `${visitorCount} portfolio visitors`}
            aria-live="polite"
          >
            <span>Visitors</span>
            <strong>{visitorCount === null ? '—' : visitorCount.toLocaleString()}</strong>
          </div>
          <a
            href="https://www.linkedin.com/in/nikhil-tyagi-6040b6216/"
            target="_blank"
            rel="noreferrer"
            className="hidden rounded-full border border-blue-200 bg-white px-4 py-2 text-xs font-semibold text-blue-700 shadow-sm transition hover:border-blue-300 hover:bg-blue-50 lg:inline-flex"
          >
            Let&apos;s Connect
          </a>
          {portfolioBuilderEnabled && (
            <Link to="/register" className="hidden rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 lg:inline-flex">
              Create a portfolio
            </Link>
          )}
        </div>

        <button
          className="rounded-xl border border-slate-200 bg-white p-2 text-xl text-slate-700 shadow-sm lg:hidden"
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Toggle menu"
          aria-expanded={isOpen}
        >
          {isOpen ? <FiX /> : <FiMenu />}
        </button>
      </div>

      {isOpen && (
        <div className="border-t border-slate-200 bg-white/95 px-4 py-4 shadow-lg lg:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1 sm:px-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setIsOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2 text-sm ${isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50'}`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <a href="https://www.linkedin.com/in/nikhil-tyagi-6040b6216/" target="_blank" rel="noreferrer" className="mt-2 rounded-xl bg-blue-600 px-3 py-2.5 text-center text-sm font-semibold text-white">
              Let&apos;s Connect
            </a>
            {portfolioBuilderEnabled && (
              <Link to="/register" onClick={() => setIsOpen(false)} className="mt-2 rounded-xl border border-blue-200 px-3 py-2.5 text-center text-sm font-semibold text-blue-700">
                Create a portfolio
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

export default Header
