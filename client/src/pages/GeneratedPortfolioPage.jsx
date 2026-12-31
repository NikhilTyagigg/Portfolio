import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import axios from 'axios'
import { AnimatePresence } from 'framer-motion'
import { portfolioBuilderApi } from '../lib/portfolioBuilder'
import { resolveTheme } from '../lib/portfolioThemes'
import PortfolioSplash3D from '../components/builder/PortfolioSplash3D'
import GeneratedPortfolioView from '../components/builder/GeneratedPortfolioView'
import '../styles/portfolioBuilder.css'

function GeneratedPortfolioPage() {
  const { username } = useParams()
  const location = useLocation()
  const [portfolio, setPortfolio] = useState(null)
  const [error, setError] = useState('')
  const [showSplash, setShowSplash] = useState(false)

  useEffect(() => {
    let active = true
    setError('')
    setPortfolio(null)

    axios
      .get(`${portfolioBuilderApi}/portfolio/${encodeURIComponent(username)}`)
      .then(({ data }) => {
        if (!active) return
        setPortfolio(data)

        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        const splashKey = `pb-splash-seen:${data.username}`
        const justGenerated = Boolean(location.state?.justGenerated)
        const alreadySeen = sessionStorage.getItem(splashKey) === 'true'

        if (!prefersReducedMotion && (justGenerated || !alreadySeen)) {
          setShowSplash(true)
          sessionStorage.setItem(splashKey, 'true')
        }
      })
      .catch((requestError) => {
        if (!active) return
        setError(
          requestError.response?.status === 404
            ? 'This portfolio does not exist.'
            : 'Unable to load this portfolio right now.'
        )
      })

    return () => {
      active = false
    }
  }, [username, location.state])

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6" style={{ background: '#f8fafc' }}>
        <div className="pb-glass max-w-md rounded-3xl p-10 text-center">
          <p className="text-lg font-bold" style={{ color: '#0f172a' }}>{error}</p>
          <Link
            to="/"
            className="mt-5 inline-block rounded-full px-6 py-2.5 text-sm font-semibold"
            style={{ background: '#2563eb', color: '#ffffff' }}
          >
            Return home
          </Link>
        </div>
      </div>
    )
  }

  if (!portfolio) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: '#f8fafc' }}>
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
          <p className="mt-4 text-sm font-medium" style={{ color: '#64748b' }}>Loading portfolio…</p>
        </div>
      </div>
    )
  }

  const theme = resolveTheme(portfolio.themePreset || portfolio.profession)

  return (
    <>
      <AnimatePresence>
        {showSplash && (
          <PortfolioSplash3D
            name={portfolio.name}
            designation={portfolio.headline || theme.label}
            theme={theme}
            onComplete={() => setShowSplash(false)}
          />
        )}
      </AnimatePresence>
      <GeneratedPortfolioView portfolio={portfolio} theme={theme} />
    </>
  )
}

export default GeneratedPortfolioPage
