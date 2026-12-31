import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { AnimatePresence, motion } from 'framer-motion'
import {
  FiArrowRight,
  FiCheck,
  FiCheckCircle,
  FiFileText,
  FiLayers,
  FiLock,
  FiShield,
  FiStar,
  FiTrash2,
  FiUploadCloud,
  FiZap
} from 'react-icons/fi'
import { portfolioBuilderApi, portfolioBuilderTokenKey } from '../lib/portfolioBuilder'
import '../styles/portfolioBuilder.css'

const MAX_BYTES = 5 * 1024 * 1024
const ACCEPTED_EXT = ['.pdf', '.docx']

const GENERATION_STEPS = [
  'Reading and verifying resume document',
  'Extracting experience, skills, projects & links',
  'Identifying profession, industry & expertise level',
  'Designing bespoke 3D theme & cinematic layout',
  'Launching your interactive portfolio'
]

const formatFileSize = (bytes) => {
  if (!bytes) return '0 KB'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function ResumeUploadPage() {
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [allowResumeDownload, setAllowResumeDownload] = useState(true)
  const [hasExistingPortfolio, setHasExistingPortfolio] = useState(false)
  const [accountName, setAccountName] = useState('')
  const [error, setError] = useState('')
  const [generating, setGenerating] = useState(false)
  const [stageIndex, setStageIndex] = useState(0)
  const inputRef = useRef(null)
  const navigate = useNavigate()
  const token = localStorage.getItem(portfolioBuilderTokenKey)

  useEffect(() => {
    if (!token) {
      navigate('/login', { replace: true })
      return
    }
    axios
      .get(`${portfolioBuilderApi}/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => {
        setAccountName(data.name || '')
        setHasExistingPortfolio(Boolean(data.hasGeneratedPortfolio))
        setAllowResumeDownload(data.allowResumeDownload !== false)
      })
      .catch((requestError) => {
        if (requestError.response?.status === 401) {
          localStorage.removeItem(portfolioBuilderTokenKey)
          navigate('/login', { replace: true })
        }
      })
  }, [navigate, token])

  useEffect(() => {
    if (!file || file.type !== 'application/pdf') {
      setPreviewUrl('')
      return undefined
    }
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  useEffect(() => {
    if (!generating) {
      setStageIndex(0)
      return undefined
    }
    const interval = window.setInterval(() => {
      setStageIndex((prev) => (prev < GENERATION_STEPS.length - 1 ? prev + 1 : prev))
    }, 650)
    return () => window.clearInterval(interval)
  }, [generating])

  const fileExtension = useMemo(() => {
    if (!file?.name) return ''
    const idx = file.name.lastIndexOf('.')
    return idx >= 0 ? file.name.slice(idx).toLowerCase() : ''
  }, [file])

  const validateAndSelect = (selected) => {
    setError('')
    if (!selected) return
    const lower = selected.name.toLowerCase()
    const validExt = ACCEPTED_EXT.some((ext) => lower.endsWith(ext))
    if (!validExt) {
      setError('Please upload a PDF (.pdf) or Word (.docx) resume file.')
      return
    }
    if (selected.size > MAX_BYTES) {
      setError('Please choose a resume file smaller than 5 MB.')
      return
    }
    setFile(selected)
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setIsDragging(false)
    const dropped = event.dataTransfer.files?.[0]
    validateAndSelect(dropped)
  }

  const handleGenerate = async () => {
    if (!file || generating) return
    setError('')
    setGenerating(true)

    try {
      const formData = new FormData()
      formData.append('resume', file)
      formData.append('allowResumeDownload', String(allowResumeDownload))

      const [{ data }] = await Promise.all([
        axios.post(`${portfolioBuilderApi}/resume/generate`, formData, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        new Promise((resolve) => window.setTimeout(resolve, 1450))
      ])

      const username = data?.portfolio?.username
      if (username) {
        // Ensure the personalized splash screen plays fresh for the newly generated portfolio
        sessionStorage.removeItem(`pb-splash-seen:${username}`)
        navigate(`/portfolio/${username}`, {
          replace: true,
          state: { justGenerated: true, summary: data.summary }
        })
      } else {
        navigate('/dashboard', { replace: true })
      }
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        localStorage.removeItem(portfolioBuilderTokenKey)
        navigate('/login', { replace: true })
        return
      }
      if (requestError.response?.status === 404 && !requestError.response?.data?.message) {
        setError('The resume generation endpoint is not active on the running backend server. Please restart your backend server and try again.')
        setGenerating(false)
        return
      }
      setError(requestError.response?.data?.message || 'Unable to generate your portfolio right now. Please try another PDF or DOCX file.')
      setGenerating(false)
    }
  }

  return (
    <section className="pb-upload-shell px-5 py-10 sm:px-10 sm:py-14">
      {/* Subtle Ambient Animated Orbs */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full blur-3xl"
        style={{ background: 'rgba(147, 197, 253, 0.35)' }}
        animate={{ x: [0, 32, 0], y: [0, 20, 0] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full blur-3xl"
        style={{ background: 'rgba(196, 181, 253, 0.32)' }}
        animate={{ x: [0, -28, 0], y: [0, -22, 0] }}
        transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
      />

      <div className="relative z-10 mx-auto max-w-4xl">
        {/* Top Utility Strip */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em]"
            style={{
              background: 'rgba(255,255,255,0.85)',
              color: '#1d4ed8',
              border: '1px solid rgba(59,130,246,0.2)'
            }}
          >
            <FiStar className="text-sm" />
            AI-Powered 3D Portfolio Studio
          </div>
          {hasExistingPortfolio && (
            <Link
              to="/dashboard"
              className="rounded-full px-4 py-2 text-xs font-semibold transition hover:opacity-85"
              style={{
                background: 'rgba(255,255,255,0.88)',
                color: '#334155',
                border: '1px solid rgba(148,163,184,0.35)'
              }}
            >
              Back to dashboard
            </Link>
          )}
        </div>

        {/* Hero Heading */}
        <motion.div
          className="text-center"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          {accountName && (
            <p className="mb-3 text-sm font-medium" style={{ color: '#475569' }}>
              Welcome{hasExistingPortfolio ? ' back' : ''}, <strong style={{ color: '#0f172a' }}>{accountName}</strong>
            </p>
          )}
          <h1
            className="mx-auto max-w-3xl text-3xl font-extrabold tracking-[-0.04em] sm:text-5xl"
            style={{ color: '#0f172a', lineHeight: 1.08 }}
          >
            Turn your resume into a stunning 3D portfolio
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 sm:text-lg" style={{ color: '#475569' }}>
            Upload your resume once. We automatically extract your story, tailor a profession-specific 3D design, and launch a cinematic website in seconds—zero manual forms.
          </p>
        </motion.div>

        {/* Upload Card / Generation Experience */}
        <div className="mt-10">
          <AnimatePresence mode="wait">
            {generating ? (
              <motion.div
                key="generating"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="pb-glass-strong mx-auto max-w-2xl rounded-[2rem] p-8 text-center sm:p-12"
              >
                <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
                  <motion.div
                    className="absolute inset-0 rounded-full"
                    style={{ border: '3px solid rgba(37,99,235,0.18)', borderTopColor: '#2563eb' }}
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
                  />
                  <motion.div
                    className="flex h-16 w-16 items-center justify-center rounded-2xl"
                    style={{ background: 'linear-gradient(135deg, #2563eb, #6366f1)', color: '#ffffff' }}
                    animate={{ scale: [1, 1.08, 1] }}
                    transition={{ duration: 1.8, repeat: Infinity }}
                  >
                    <FiZap className="text-2xl" />
                  </motion.div>
                </div>

                <h2 className="mt-6 text-2xl font-bold" style={{ color: '#0f172a' }}>
                  Crafting your cinematic 3D portfolio…
                </h2>
                <p className="mt-2 text-sm" style={{ color: '#64748b' }}>
                  Analyzing <strong style={{ color: '#334155' }}>{file?.name}</strong> strictly from your resume content
                </p>

                <div className="mt-8 space-y-3 text-left">
                  {GENERATION_STEPS.map((label, idx) => {
                    const done = idx < stageIndex
                    const active = idx === stageIndex
                    return (
                      <motion.div
                        key={label}
                        initial={{ opacity: 0.4, x: -6 }}
                        animate={{ opacity: done || active ? 1 : 0.42, x: 0 }}
                        className="flex items-center gap-3 rounded-2xl px-4 py-3"
                        style={{
                          background: active ? 'rgba(37,99,235,0.08)' : done ? 'rgba(16,185,129,0.07)' : 'rgba(248,250,252,0.7)',
                          border: `1px solid ${active ? 'rgba(37,99,235,0.22)' : done ? 'rgba(16,185,129,0.22)' : 'rgba(226,232,240,0.8)'}`
                        }}
                      >
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs"
                          style={{
                            background: done ? '#10b981' : active ? '#2563eb' : '#cbd5e1',
                            color: '#ffffff'
                          }}
                        >
                          {done ? <FiCheck /> : idx + 1}
                        </span>
                        <span className="text-sm font-medium" style={{ color: done || active ? '#0f172a' : '#64748b' }}>
                          {label}
                        </span>
                      </motion.div>
                    )
                  })}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="upload-form"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="space-y-6"
              >
                {/* Dropzone */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => inputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      inputRef.current?.click()
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setIsDragging(true)
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`pb-dropzone cursor-pointer rounded-[2rem] p-8 text-center sm:p-12 ${isDragging ? 'is-dragging' : ''}`}
                  aria-label="Upload resume PDF or DOCX"
                >
                  <input
                    ref={inputRef}
                    type="file"
                    accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    className="sr-only"
                    onChange={(e) => validateAndSelect(e.target.files?.[0])}
                  />

                  <motion.div
                    className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl"
                    style={{
                      background: 'linear-gradient(145deg, #2563eb, #6366f1)',
                      color: '#ffffff',
                      boxShadow: '0 16px 36px rgba(37, 99, 235, 0.28)'
                    }}
                    animate={isDragging ? { scale: 1.12, y: -6 } : { scale: 1, y: [0, -5, 0] }}
                    transition={isDragging ? { duration: 0.2 } : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <FiUploadCloud className="text-4xl" />
                  </motion.div>

                  <h2 className="mt-6 text-xl font-bold sm:text-2xl" style={{ color: '#0f172a' }}>
                    {isDragging ? 'Drop your resume right here' : file ? 'Resume ready — click to replace' : 'Drag & drop your resume here'}
                  </h2>
                  <p className="mt-2 text-sm sm:text-base" style={{ color: '#64748b' }}>
                    or <span className="font-semibold underline" style={{ color: '#2563eb' }}>browse files</span> from your computer
                  </p>

                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold">
                    <span className="rounded-full px-3 py-1" style={{ background: '#eff6ff', color: '#1d4ed8' }}>PDF supported</span>
                    <span className="rounded-full px-3 py-1" style={{ background: '#f5f3ff', color: '#6d28d9' }}>DOCX supported</span>
                    <span className="rounded-full px-3 py-1" style={{ background: '#f1f5f9', color: '#475569' }}>Max 5 MB</span>
                  </div>
                </div>

                {/* File Preview */}
                <AnimatePresence>
                  {file && (
                    <motion.div
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="pb-glass-strong overflow-hidden rounded-[1.75rem]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 px-6 py-4">
                        <div className="flex min-w-0 items-center gap-4">
                          <div
                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xl"
                            style={{
                              background: fileExtension === '.pdf' ? '#fef2f2' : '#eff6ff',
                              color: fileExtension === '.pdf' ? '#dc2626' : '#2563eb'
                            }}
                          >
                            <FiFileText />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold sm:text-base" style={{ color: '#0f172a' }}>{file.name}</p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs" style={{ color: '#64748b' }}>
                              <span className="inline-flex items-center gap-1 font-semibold" style={{ color: '#059669' }}>
                                <FiCheckCircle /> Ready to analyze
                              </span>
                              <span>·</span>
                              <span>{fileExtension.replace('.', '').toUpperCase()}</span>
                              <span>·</span>
                              <span>{formatFileSize(file.size)}</span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setFile(null)
                            if (inputRef.current) inputRef.current.value = ''
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition hover:opacity-80"
                          style={{ background: '#fef2f2', color: '#dc2626' }}
                        >
                          <FiTrash2 /> Remove
                        </button>
                      </div>

                      {previewUrl ? (
                        <div className="bg-slate-100/70 p-4">
                          <object
                            data={`${previewUrl}#toolbar=0&navpanes=0&scrollbar=1`}
                            type="application/pdf"
                            className="h-72 w-full rounded-2xl border border-slate-200 bg-white sm:h-80"
                            aria-label={`Preview of ${file.name}`}
                          >
                            <p className="p-6 text-center text-sm" style={{ color: '#64748b' }}>
                              PDF preview unavailable in this browser. Your file is selected and ready to generate.
                            </p>
                          </object>
                        </div>
                      ) : (
                        <div className="flex items-center gap-4 px-6 py-5" style={{ background: 'rgba(248,250,252,0.85)' }}>
                          <FiLayers className="shrink-0 text-2xl" style={{ color: '#2563eb' }} />
                          <p className="text-sm" style={{ color: '#475569' }}>
                            Word document verified. We will extract all structured text, headings, and embedded hyperlinks (GitHub, LinkedIn, projects) when you generate your portfolio.
                          </p>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Options + Generate CTA */}
                <div className="pb-glass-strong flex flex-col items-start justify-between gap-5 rounded-[1.75rem] p-6 sm:flex-row sm:items-center">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={allowResumeDownload}
                      onChange={(e) => setAllowResumeDownload(e.target.checked)}
                      className="h-4 w-4 rounded accent-blue-600"
                    />
                    <span className="text-sm font-medium" style={{ color: '#334155' }}>
                      Allow visitors to download my resume from my portfolio
                    </span>
                  </label>

                  <button
                    type="button"
                    disabled={!file || generating}
                    onClick={handleGenerate}
                    className="inline-flex w-full shrink-0 items-center justify-center gap-2.5 rounded-full px-8 py-4 text-sm font-bold shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 sm:w-auto sm:text-base"
                    style={{
                      background: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
                      color: '#ffffff',
                      boxShadow: file ? '0 14px 32px rgba(37, 99, 235, 0.32)' : 'none'
                    }}
                  >
                    <FiStar />
                    Generate My Portfolio
                    <FiArrowRight />
                  </button>
                </div>

                {error && (
                  <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm font-medium" style={{ color: '#b91c1c' }}>
                    {error}
                  </p>
                )}

                {/* Subtle Trust Badges */}
                <div className="grid gap-4 pt-2 sm:grid-cols-3">
                  {[
                    {
                      icon: FiStar,
                      title: 'Profession-tailored 3D',
                      text: 'Software, Data, Design, Mechanical, Marketing, Finance & Student themes.'
                    },
                    {
                      icon: FiShield,
                      title: 'Zero fabricated claims',
                      text: 'Every role, skill, link & metric comes strictly from your uploaded resume.'
                    },
                    {
                      icon: FiLock,
                      title: 'Private & independent',
                      text: 'Your account email stays hidden and your portfolio lives at its own URL.'
                    }
                  ].map((item) => {
                    const Icon = item.icon
                    return (
                      <div key={item.title} className="pb-glass rounded-2xl p-5">
                        <Icon className="text-lg" style={{ color: '#2563eb' }} />
                        <h3 className="mt-3 text-sm font-bold" style={{ color: '#0f172a' }}>{item.title}</h3>
                        <p className="mt-1 text-xs leading-5" style={{ color: '#64748b' }}>{item.text}</p>
                      </div>
                    )
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}

export default ResumeUploadPage
