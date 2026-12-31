import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import axios from 'axios'
import { AnimatePresence, motion } from 'framer-motion'
import {
  FiCheck,
  FiCopy,
  FiEye,
  FiGlobe,
  FiLayers,
  FiUploadCloud,
  FiX
} from 'react-icons/fi'
import { portfolioBuilderApi, portfolioBuilderTokenKey } from '../lib/portfolioBuilder'
import { THEME_OPTIONS, resolveTheme } from '../lib/portfolioThemes'
import PortfolioSplash3D from '../components/builder/PortfolioSplash3D'
import GeneratedPortfolioView from '../components/builder/GeneratedPortfolioView'
import '../styles/portfolioBuilder.css'

function GeneratedPortfolioPage() {
  const { username } = useParams()
  const location = useLocation()
  const [portfolio, setPortfolio] = useState(null)
  const [error, setError] = useState('')
  const [showSplash, setShowSplash] = useState(false)
  const [showThemes, setShowThemes] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [justPublished, setJustPublished] = useState(false)
  const [copied, setCopied] = useState(false)
  const [actionError, setActionError] = useState('')
  const token = localStorage.getItem(portfolioBuilderTokenKey)

  useEffect(() => {
    let active = true
    setError('')
    setPortfolio(null)

    const headers = token ? { Authorization: `Bearer ${token}` } : {}
    axios
      .get(`${portfolioBuilderApi}/portfolio/${encodeURIComponent(username)}`, { headers })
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
            ? requestError.response?.data?.message || 'This portfolio does not exist.'
            : 'Unable to load this portfolio right now.'
        )
      })

    return () => {
      active = false
    }
  }, [username, location.state, token])

  const handlePublish = async () => {
    if (!token || publishing) return
    setPublishing(true)
    setActionError('')
    try {
      const { data } = await axios.post(
        `${portfolioBuilderApi}/me/publish`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setPortfolio(data.portfolio)
      setShowThemes(false)
      setJustPublished(true)
    } catch (requestError) {
      setActionError(requestError.response?.data?.message || 'Could not publish right now. Please try again.')
    } finally {
      setPublishing(false)
    }
  }

  const handleSwitchTheme = async (themePreset) => {
    if (!token) return
    setActionError('')
    try {
      const { data } = await axios.patch(
        `${portfolioBuilderApi}/me/settings`,
        { themePreset },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setPortfolio((current) => ({ ...current, ...data, isOwner: true }))
    } catch (requestError) {
      setActionError(requestError.response?.data?.message || 'Could not update theme right now.')
    }
  }

  const liveUrl = `${window.location.origin}/portfolio/${username}`

  const handleCopyLiveUrl = async () => {
    try {
      await navigator.clipboard.writeText(liveUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      // Fallback: ignore clipboard block silently
    }
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6" style={{ background: '#f8fafc' }}>
        <div className="pb-glass max-w-md rounded-3xl p-10 text-center">
          <p className="text-lg font-bold" style={{ color: '#0f172a' }}>{error}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/"
              className="rounded-full px-6 py-2.5 text-sm font-semibold"
              style={{ background: '#2563eb', color: '#ffffff' }}
            >
              Return home
            </Link>
            <Link
              to="/login"
              className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold"
              style={{ color: '#334155' }}
            >
              Owner sign in
            </Link>
          </div>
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
  const isOwnerDraft = Boolean(portfolio.isOwner && portfolio.isPublished === false)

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

      {/* Owner Draft Preview & One-Click Publish Bar */}
      <AnimatePresence>
        {!showSplash && isOwnerDraft && (
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-5 left-1/2 z-50 w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2"
          >
            <AnimatePresence>
              {showThemes && (
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.97 }}
                  className="pb-glass-strong mb-3 rounded-3xl p-4"
                >
                  <div className="mb-3 flex items-center justify-between px-1">
                    <span className="text-xs font-bold uppercase tracking-[0.18em]" style={{ color: theme.ink }}>
                      Try another 3D style
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowThemes(false)}
                      aria-label="Close theme picker"
                      className="rounded-full p-1 hover:bg-slate-100"
                      style={{ color: theme.muted }}
                    >
                      <FiX />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {THEME_OPTIONS.map((option) => {
                      const active = option.key === (portfolio.themePreset || 'general')
                      return (
                        <button
                          key={option.key}
                          type="button"
                          onClick={() => handleSwitchTheme(option.key)}
                          className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-left transition"
                          style={{
                            background: active ? option.accentSoft : 'rgba(255,255,255,0.9)',
                            border: `1.5px solid ${active ? option.accent : 'rgba(226,232,240,0.9)'}`
                          }}
                        >
                          <span
                            className="h-5 w-5 shrink-0 rounded-lg"
                            style={{ background: `linear-gradient(135deg, ${option.accent}, ${option.accent2})` }}
                          />
                          <span className="truncate text-xs font-semibold" style={{ color: '#0f172a' }}>
                            {option.label.split(' ')[0]}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="pb-glass-strong flex flex-wrap items-center justify-between gap-3 rounded-full px-4 py-3 sm:px-6">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full" style={{ background: 'rgba(245,158,11,0.16)', color: '#b45309' }}>
                  <FiEye />
                </span>
                <div>
                  <p className="text-xs font-bold sm:text-sm" style={{ color: '#0f172a' }}>Private Draft Preview</p>
                  <p className="hidden text-[11px] sm:block" style={{ color: '#64748b' }}>Only you can see this until you publish</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowThemes((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold transition hover:bg-slate-50"
                  style={{ color: '#334155' }}
                >
                  <FiLayers /> Theme
                </button>
                <Link
                  to="/upload"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold transition hover:bg-slate-50"
                  style={{ color: '#334155' }}
                >
                  <FiUploadCloud /> Re-upload
                </Link>
                <button
                  type="button"
                  disabled={publishing}
                  onClick={handlePublish}
                  className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold shadow-lg transition hover:-translate-y-0.5 disabled:opacity-60 sm:text-sm"
                  style={{
                    background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
                    color: '#ffffff'
                  }}
                >
                  <FiGlobe />
                  {publishing ? 'Publishing…' : 'Love it? Publish Live'}
                </button>
              </div>
            </div>

            {actionError && (
              <p role="alert" className="mt-2 rounded-2xl bg-red-50 px-4 py-2 text-center text-xs font-medium" style={{ color: '#b91c1c' }}>
                {actionError}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live Celebration Modal when Published */}
      <AnimatePresence>
        {justPublished && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[130] flex items-center justify-center p-5"
            style={{ background: 'rgba(15, 23, 42, 0.36)', backdropFilter: 'blur(8px)' }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="pb-glass-strong relative w-full max-w-md rounded-[2rem] p-8 text-center"
            >
              <button
                type="button"
                aria-label="Close"
                onClick={() => setJustPublished(false)}
                className="absolute right-5 top-5 rounded-full p-2 hover:bg-slate-100"
                style={{ color: '#64748b' }}
              >
                <FiX />
              </button>

              <div
                className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl text-3xl"
                style={{ background: 'rgba(16,185,129,0.14)', color: '#059669' }}
              >
                <FiGlobe />
              </div>

              <h2 className="mt-5 text-2xl font-extrabold" style={{ color: '#0f172a' }}>
                Your 3D portfolio is live!
              </h2>
              <p className="mt-2 text-sm leading-6" style={{ color: '#475569' }}>
                Anyone with this link can now experience your personalized portfolio:
              </p>

              <div className="mt-5 flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left">
                <span className="truncate text-xs font-semibold sm:text-sm" style={{ color: theme.accentText }}>
                  {liveUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopyLiveUrl}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold"
                  style={{
                    background: copied ? 'rgba(16,185,129,0.14)' : theme.accentSoft,
                    color: copied ? '#059669' : theme.accentText
                  }}
                >
                  {copied ? <FiCheck /> : <FiCopy />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setJustPublished(false)}
                  className="rounded-full px-6 py-2.5 text-sm font-bold"
                  style={{
                    background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
                    color: '#ffffff'
                  }}
                >
                  Explore Live Site
                </button>
                <Link
                  to="/dashboard"
                  className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold"
                  style={{ color: '#334155' }}
                >
                  Open Dashboard
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

export default GeneratedPortfolioPage
