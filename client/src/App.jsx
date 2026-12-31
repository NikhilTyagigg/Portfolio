import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { lazy, Suspense, useEffect, useState } from 'react'
import Header from './components/Header'
import Footer from './components/Footer'
import IntroSplash from './components/IntroSplash'
import HomePage from './pages/HomePage'
import { portfolioBuilderEnabled } from './lib/portfolioBuilder'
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
const RegisterPage = lazy(() => import('./pages/PortfolioBuilderAuthPage').then((module) => ({ default: module.RegisterPage })))
const LoginPage = lazy(() => import('./pages/PortfolioBuilderAuthPage').then((module) => ({ default: module.LoginPage })))
const ResumeUploadPage = lazy(() => import('./pages/ResumeUploadPage'))
const PortfolioBuilderDashboardPage = lazy(() => import('./pages/PortfolioBuilderDashboardPage'))
const GeneratedPortfolioPage = lazy(() => import('./pages/GeneratedPortfolioPage'))

function PortfolioBuilderDisabledPage() {
  return (
    <div className="soft-card mx-auto my-12 max-w-2xl rounded-3xl p-8 text-center">
      <h1 className="text-2xl font-bold text-slate-900">Portfolio builder is unavailable</h1>
      <p className="mt-3 text-slate-600">The portfolio builder is currently disabled. The original portfolio remains available.</p>
    </div>
  )
}

function PortfolioPathUnavailablePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <section className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Portfolio unavailable</p>
        <h1 className="mt-3 text-2xl font-extrabold text-slate-900">No portfolio was specified</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          A username is required to open a public portfolio. Check the link and try again.
        </p>
        <Link
          to="/register"
          className="mt-6 inline-flex rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          Create your own portfolio
        </Link>
      </section>
    </main>
  )
}

const isStandaloneGeneratedRoute = (pathname) => pathname === '/portfolio' || pathname.startsWith('/portfolio/')
const isBuilderRoute = (pathname) => (
  pathname === '/register'
  || pathname === '/login'
  || pathname === '/upload'
  || pathname === '/dashboard'
  || pathname === '/portfolio'
  || pathname.startsWith('/portfolio/')
)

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
          <Route path="/register" element={portfolioBuilderEnabled ? <RegisterPage /> : <PortfolioBuilderDisabledPage />} />
          <Route path="/login" element={portfolioBuilderEnabled ? <LoginPage /> : <PortfolioBuilderDisabledPage />} />
          <Route path="/upload" element={portfolioBuilderEnabled ? <ResumeUploadPage /> : <PortfolioBuilderDisabledPage />} />
          <Route path="/dashboard" element={portfolioBuilderEnabled ? <PortfolioBuilderDashboardPage /> : <PortfolioBuilderDisabledPage />} />
          <Route path="/portfolio/:username" element={portfolioBuilderEnabled ? <GeneratedPortfolioPage /> : <PortfolioBuilderDisabledPage />} />
        </Routes>
      </Suspense>
    </motion.div>
  )
}

function AppLayout() {
  const location = useLocation()
  const standalone = isStandaloneGeneratedRoute(location.pathname)
  const onBuilderPage = isBuilderRoute(location.pathname)

  const [showSplash, setShowSplash] = useState(() => {
    if (onBuilderPage) return false
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    return !sessionStorage.getItem('portfolio-intro-seen')
  })

  useEffect(() => {
    if (!showSplash || onBuilderPage) return undefined

    sessionStorage.setItem('portfolio-intro-seen', 'true')
    const timeout = window.setTimeout(() => setShowSplash(false), 1950)
    return () => window.clearTimeout(timeout)
  }, [showSplash, onBuilderPage])

  if (standalone) {
    return (
      <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">Loading portfolio…</div>}>
        <Routes>
          <Route path="/portfolio" element={<PortfolioPathUnavailablePage />} />
          <Route path="/portfolio/:username" element={portfolioBuilderEnabled ? <GeneratedPortfolioPage /> : <PortfolioBuilderDisabledPage />} />
          <Route path="/portfolio/*" element={<PortfolioPathUnavailablePage />} />
        </Routes>
      </Suspense>
    )
  }

  return (
    <div className="site-shell">
      <Header />
      <main className="site-content mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <RoutedContent />
      </main>
      <Footer />
      <AnimatePresence>
        {showSplash && !onBuilderPage && <IntroSplash onSkip={() => setShowSplash(false)} />}
      </AnimatePresence>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AppLayout />
    </BrowserRouter>
  )
}

export default App
