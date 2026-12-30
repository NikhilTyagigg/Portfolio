import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { lazy, Suspense, useEffect, useState } from 'react'
import Header from './components/Header'
import Footer from './components/Footer'
import IntroSplash from './components/IntroSplash'
import HomePage from './pages/HomePage'
import './index.css'
import './App.css'

const AboutPage = lazy(() => import('./pages/AboutPage'))
const EducationPage = lazy(() => import('./pages/EducationPage'))
const ExperiencePage = lazy(() => import('./pages/ExperiencePage'))
const SkillsPage = lazy(() => import('./pages/SkillsPage'))
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'))
const ResumePage = lazy(() => import('./pages/ResumePage'))
const GithubDashboardPage = lazy(() => import('./pages/GithubDashboardPage'))
const ContactPage = lazy(() => import('./pages/ContactPage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))

function RoutedContent() {
  const location = useLocation()

  return (
    <motion.div
      key={location.pathname}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <Suspense fallback={<div className="soft-card mx-auto my-12 max-w-3xl rounded-3xl p-8 text-center text-slate-500">Loading page…</div>}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/education" element={<EducationPage />} />
          <Route path="/experience" element={<ExperiencePage />} />
          <Route path="/skills" element={<SkillsPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/resume" element={<ResumePage />} />
          <Route path="/github" element={<GithubDashboardPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </Suspense>
    </motion.div>
  )
}

function App() {
  const [showSplash, setShowSplash] = useState(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    return !sessionStorage.getItem('portfolio-intro-seen')
  })

  useEffect(() => {
    if (!showSplash) return undefined

    sessionStorage.setItem('portfolio-intro-seen', 'true')
    const timeout = window.setTimeout(() => setShowSplash(false), 1950)
    return () => window.clearTimeout(timeout)
  }, [showSplash])

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <div className="site-shell">
        <Header />
        <main className="site-content mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <RoutedContent />
        </main>
        <Footer />
        <AnimatePresence>
          {showSplash && <IntroSplash onSkip={() => setShowSplash(false)} />}
        </AnimatePresence>
      </div>
    </BrowserRouter>
  )
}

export default App
