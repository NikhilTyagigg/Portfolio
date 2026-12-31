/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import axios from 'axios'
import { Link, useNavigate } from 'react-router-dom'
import {
  FiCheck,
  FiChevronDown,
  FiChevronUp,
  FiCopy,
  FiExternalLink,
  FiEye,
  FiGlobe,
  FiLogOut,
  FiSliders,
  FiUploadCloud
} from 'react-icons/fi'
import { portfolioBuilderApi, portfolioBuilderTokenKey } from '../lib/portfolioBuilder'
import { THEME_OPTIONS, resolveTheme } from '../lib/portfolioThemes'
import PortfolioPublishSuccess from '../components/builder/PortfolioPublishSuccess'
import '../styles/portfolioBuilder.css'

const emptyPortfolio = {
  name: '',
  headline: '',
  bio: '',
  location: '',
  contactEmail: '',
  phone: '',
  website: '',
  github: '',
  linkedin: '',
  skills: [],
  projects: [],
  experience: [],
  education: [],
  certifications: [],
  achievements: [],
  themePreset: 'general',
  allowResumeDownload: true,
  hasGeneratedPortfolio: false,
  isPublished: false
}

const formatRecords = (records, fields) => (records || [])
  .map((record) => fields.map((field) => field === 'techStack'
    ? (record[field] || []).join(', ')
    : record[field] || '').join(' | '))
  .join('\n')

const parseRecords = (value, fields, requiredField) => value
  .split('\n')
  .map((line) => line.trim())
  .filter(Boolean)
  .map((line, index) => {
    const values = line.split('|').map((item) => item.trim())
    if (values.length > fields.length || !values[fields.indexOf(requiredField)]) {
      throw new Error(`Entry ${index + 1} needs a ${requiredField} and may contain at most ${fields.length} fields separated by |.`)
    }
    return Object.fromEntries(fields.map((field, fieldIndex) => {
      const val = values[fieldIndex] || ''
      return [field, field === 'techStack' ? val.split(',').map((item) => item.trim()).filter(Boolean) : val]
    }))
  })

function PortfolioBuilderDashboardPage() {
  const [portfolio, setPortfolio] = useState(emptyPortfolio)
  const [skillsText, setSkillsText] = useState('')
  const [projectsText, setProjectsText] = useState('')
  const [experienceText, setExperienceText] = useState('')
  const [educationText, setEducationText] = useState('')
  const [showEditor, setShowEditor] = useState(false)
  const [copied, setCopied] = useState(false)
  const [publishedDialogOpen, setPublishedDialogOpen] = useState(false)
  const [publishedUrl, setPublishedUrl] = useState('')
  const [publishing, setPublishing] = useState(false)
  const [unpublishing, setUnpublishing] = useState(false)
  const [unpublishError, setUnpublishError] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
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
        if (!data.hasGeneratedPortfolio) {
          navigate('/upload', { replace: true })
          return
        }
        setPortfolio(data)
        setSkillsText((data.skills || []).join(', '))
        setProjectsText(formatRecords(data.projects, ['title', 'description', 'url', 'techStack']))
        setExperienceText(formatRecords(data.experience, ['role', 'company', 'period', 'description']))
        setEducationText(formatRecords(data.education, ['degree', 'institution', 'period', 'details']))
      })
      .catch((requestError) => {
        if (requestError.response?.status === 401) {
          localStorage.removeItem(portfolioBuilderTokenKey)
          navigate('/login', { replace: true })
          return
        }
        setError(requestError.response?.data?.message || 'Unable to load your portfolio.')
      })
      .finally(() => setLoading(false))
  }, [navigate, token])

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('edit') === 'true') {
      setShowEditor(true)
    }
  }, [])

  const updateSetting = async (patch) => {
    setError('')
    setMessage('')
    try {
      const { data } = await axios.patch(`${portfolioBuilderApi}/me/settings`, patch, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setPortfolio(data)
      setMessage('Portfolio setting updated.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update setting.')
    }
  }

  const saveManualEdits = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')
    setSaving(true)
    try {
      const updates = {
        name: portfolio.name,
        headline: portfolio.headline,
        bio: portfolio.bio,
        location: portfolio.location,
        contactEmail: portfolio.contactEmail || '',
        phone: portfolio.phone || '',
        website: portfolio.website,
        github: portfolio.github,
        linkedin: portfolio.linkedin,
        profilePicture: portfolio.profilePicture || '',
        templateId: portfolio.templateId || portfolio.themePreset,
        templateVersion: portfolio.templateVersion || '1.0.0',
        themeConfiguration: portfolio.themeConfiguration || {},
        animationConfiguration: portfolio.animationConfiguration || {},
        allowResumeDownload: portfolio.allowResumeDownload !== false,
        allowIndexing: portfolio.allowIndexing !== false,
        skills: skillsText.split(',').map((skill) => skill.trim()).filter(Boolean),
        projects: parseRecords(projectsText, ['title', 'description', 'url', 'techStack'], 'title'),
        experience: parseRecords(experienceText, ['role', 'company', 'period', 'description'], 'role'),
        education: parseRecords(educationText, ['degree', 'institution', 'period', 'details'], 'degree')
      }
      const response = await axios.put(`${portfolioBuilderApi}/me`, updates, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setPortfolio(response.data)
      setMessage(response.data.hasUnpublishedChanges
        ? 'Your changes are saved as a draft. Publish Changes to update the live site.'
        : 'Your portfolio changes are saved.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Unable to save your portfolio.')
    } finally {
      setSaving(false)
    }
  }

  const updateField = (event) => {
    setPortfolio((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const copyLink = async () => {
    const shareUrl = `${window.location.origin}/portfolio/${portfolio.portfolioSlug || portfolio.username}`
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setMessage(shareUrl)
    }
  }

  const publishPortfolio = async () => {
    if (publishing) return
    setPublishing(true)
    setError('')
    setMessage('')
    try {
      const { data } = await axios.post(`${portfolioBuilderApi}/me/publish`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const slug = data.portfolioSlug || data.portfolio?.portfolioSlug || portfolio.username
      const { data: publicData } = await axios.get(
        `${portfolioBuilderApi}/portfolio/${encodeURIComponent(slug)}`,
        { headers: { 'Cache-Control': 'no-cache' } }
      )
      if (publicData.publishStatus !== 'PUBLISHED' || publicData.username !== portfolio.username) {
        throw new Error('The server saved the publish request but did not confirm public availability. Please retry.')
      }
      setPortfolio({ ...data.portfolio, ...publicData, isOwner: true, hasUnpublishedChanges: false })
      setPublishedUrl(data.publicUrl || `${window.location.origin}${data.publicPath || `/portfolio/${slug}`}`)
      setPublishedDialogOpen(true)
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Unable to publish your portfolio.')
    } finally {
      setPublishing(false)
    }
  }

  const unpublishPortfolio = async () => {
    setUnpublishing(true)
    setUnpublishError('')
    try {
      const { data } = await axios.post(`${portfolioBuilderApi}/me/unpublish`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      try {
        await axios.get(`${portfolioBuilderApi}/portfolio/${encodeURIComponent(portfolio.username)}`, {
          headers: { 'Cache-Control': 'no-cache' }
        })
        throw new Error('The server has not yet removed public access. Please try again.')
      } catch (requestError) {
        if (requestError.response?.status !== 404) throw requestError
      }
      setPortfolio(data.portfolio)
      setPublishedDialogOpen(false)
      setMessage('Your portfolio is unpublished and no longer publicly accessible.')
    } catch (requestError) {
      const message = requestError.response?.data?.message || requestError.message || 'Unable to unpublish your portfolio.'
      setUnpublishError(message)
      setError(message)
    } finally {
      setUnpublishing(false)
    }
  }

  const logout = () => {
    localStorage.removeItem(portfolioBuilderTokenKey)
    navigate('/login')
  }

  if (loading) {
    return <div className="py-16 text-center text-sm font-medium text-slate-600">Loading your portfolio dashboard…</div>
  }

  const theme = resolveTheme(portfolio.templateId || portfolio.themePreset || portfolio.profession, portfolio.themeConfiguration)

  return (
    <section className="mx-auto max-w-5xl space-y-6 py-8">
      {/* Top Personalized Header */}
      <div className="pb-glass-strong flex flex-wrap items-center justify-between gap-5 rounded-[2rem] p-7 sm:p-9">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-xs font-bold uppercase tracking-[0.22em]" style={{ color: theme.accentText }}>
              {portfolio.professionLabel || theme.label}
              {portfolio.experienceLevel ? ` · ${portfolio.experienceLevel}` : ''}
            </p>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em]"
              style={{
                background: portfolio.isPublished === true ? 'rgba(16,185,129,0.14)' : 'rgba(245,158,11,0.16)',
                color: portfolio.isPublished === true ? '#047857' : '#b45309'
              }}
            >
              {portfolio.isPublished === true ? <FiGlobe /> : <FiEye />}
              {portfolio.isPublished === true ? 'Live' : 'Draft'}
            </span>
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight" style={{ color: '#0f172a' }}>
            {portfolio.name}
          </h1>
          <p className="mt-1 text-sm" style={{ color: '#64748b' }}>
            Public portfolio: <strong style={{ color: '#334155' }}>/portfolio/{portfolio.portfolioSlug || portfolio.username}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={publishing || (portfolio.isPublished === true && !portfolio.hasUnpublishedChanges)}
            onClick={publishPortfolio}
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold shadow-md transition hover:-translate-y-0.5"
            style={{
              background: portfolio.isPublished !== true || portfolio.hasUnpublishedChanges ? 'linear-gradient(135deg, #10b981, #059669)' : 'rgba(241,245,249,0.95)',
              color: portfolio.isPublished !== true || portfolio.hasUnpublishedChanges ? '#ffffff' : '#64748b',
              border: portfolio.isPublished !== true || portfolio.hasUnpublishedChanges ? 'none' : '1px solid rgba(203,213,225,0.9)'
            }}
          >
            <FiGlobe />
            {publishing ? 'Publishing…' : portfolio.isPublished === true ? (portfolio.hasUnpublishedChanges ? 'Publish Changes' : 'Published') : 'Publish Live'}
          </button>
          {portfolio.isPublished === true && (
            <button
              type="button"
              disabled={unpublishing}
              onClick={unpublishPortfolio}
              className="rounded-full border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 disabled:opacity-60"
            >
              {unpublishing ? 'Unpublishing…' : 'Unpublish'}
            </button>
          )}
          <Link
            to={`/portfolio/${portfolio.username}`}
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold shadow-md transition hover:-translate-y-0.5"
            style={{
              background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
              color: '#ffffff'
            }}
          >
            {portfolio.isPublished === true ? 'View Live Portfolio' : 'Preview 3D Portfolio'} <FiExternalLink />
          </Link>
          <Link
            to="/upload"
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <FiUploadCloud /> Re-upload Resume
          </Link>
          {portfolio.isPublished === true && (
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              {copied ? <FiCheck style={{ color: '#059669' }} /> : <FiCopy />}
              {copied ? 'Copied' : 'Copy Link'}
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <FiLogOut /> Sign out
          </button>
        </div>
      </div>

      {/* Extracted Content Summary */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Skills', value: portfolio.skills?.length || 0 },
          { label: 'Experience', value: portfolio.experience?.length || 0 },
          { label: 'Projects', value: portfolio.projects?.length || 0 },
          { label: 'Education', value: portfolio.education?.length || 0 },
          { label: 'Certifications', value: portfolio.certifications?.length || 0 },
          { label: 'Achievements', value: portfolio.achievements?.length || 0 }
        ].map((stat) => (
          <div key={stat.label} className="pb-glass rounded-2xl p-5 text-center">
            <div className="text-2xl font-extrabold" style={{ color: theme.accentText }}>{stat.value}</div>
            <div className="mt-1 text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: '#64748b' }}>
              {stat.label}
            </div>
          </div>
        ))}
      </div>

      {/* Design Theme & Resume Download Preferences */}
      <div className="pb-glass-strong space-y-6 rounded-[2rem] p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold" style={{ color: '#0f172a' }}>3D Design Preset</h2>
            <p className="text-sm" style={{ color: '#64748b' }}>
              Auto-selected for <strong>{portfolio.professionLabel || theme.label}</strong>. Switch presets anytime to preview another visual identity.
            </p>
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={portfolio.allowResumeDownload !== false}
              onChange={(e) => updateSetting({ allowResumeDownload: e.target.checked })}
              className="h-4 w-4 rounded accent-blue-600"
            />
            Public resume download
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {THEME_OPTIONS.map((option) => {
            const active = option.key === (portfolio.themePreset || 'general')
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => updateSetting({ themePreset: option.key })}
                className="flex items-center gap-3 rounded-2xl p-3.5 text-left transition hover:-translate-y-0.5"
                style={{
                  background: active ? option.accentSoft : 'rgba(255,255,255,0.85)',
                  border: `1.5px solid ${active ? option.accent : 'rgba(226,232,240,0.9)'}`
                }}
              >
                <span
                  className="h-8 w-8 shrink-0 rounded-xl"
                  style={{ background: `linear-gradient(135deg, ${option.accent}, ${option.accent2})` }}
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold" style={{ color: '#0f172a' }}>{option.name}</span>
                  <span className="block truncate text-xs" style={{ color: '#64748b' }}>{option.label}</span>
                </span>
              </button>
            )
          })}
        </div>

        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {message && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-700">{message}</p>}
      </div>

      {/* Optional Collapsed Fine-Tune Editor */}
      <div className="pb-glass rounded-[2rem]">
        <button
          type="button"
          onClick={() => setShowEditor((prev) => !prev)}
          className="flex w-full items-center justify-between px-7 py-5 text-left"
        >
          <span className="flex items-center gap-2.5 text-sm font-bold" style={{ color: '#0f172a' }}>
            <FiSliders style={{ color: theme.accent }} />
            Optional: Fine-tune extracted details
          </span>
          {showEditor ? <FiChevronUp /> : <FiChevronDown />}
        </button>

        {showEditor && (
          <form onSubmit={saveManualEdits} className="space-y-5 border-t border-slate-200/80 p-7">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Name" name="name" value={portfolio.name} onChange={updateField} required />
              <TextField label="Headline" name="headline" value={portfolio.headline} onChange={updateField} />
              <TextField label="Location" name="location" value={portfolio.location} onChange={updateField} />
              <TextField label="Contact Email (public)" name="contactEmail" value={portfolio.contactEmail} onChange={updateField} />
              <TextField label="Phone" name="phone" value={portfolio.phone} onChange={updateField} />
              <TextField label="Website URL" name="website" value={portfolio.website} onChange={updateField} />
              <TextField label="GitHub URL" name="github" value={portfolio.github} onChange={updateField} />
              <TextField label="LinkedIn URL" name="linkedin" value={portfolio.linkedin} onChange={updateField} />
              <TextField label="Profile picture URL" name="profilePicture" value={portfolio.profilePicture} onChange={updateField} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                Accent color
                <input
                  type="color"
                  value={portfolio.themeConfiguration?.accent || theme.accent}
                  onChange={(event) => setPortfolio((current) => ({
                    ...current,
                    themeConfiguration: { ...current.themeConfiguration, accent: event.target.value }
                  }))}
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white p-1"
                />
              </label>
              {[
                ['splashEnabled', 'Cinematic splash screen'],
                ['sceneEnabled', '3D scene'],
                ['scrollAnimations', 'Scroll animations']
              ].map(([key, label]) => (
                <label key={key} className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={portfolio.animationConfiguration?.[key] !== false}
                    onChange={(event) => setPortfolio((current) => ({
                      ...current,
                      animationConfiguration: {
                        ...current.animationConfiguration,
                        [key]: event.target.checked
                      }
                    }))}
                    className="h-4 w-4 rounded accent-blue-600"
                  />
                  {label}
                </label>
              ))}
              <label className="block text-sm font-medium text-slate-700">
                Parallax intensity
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={portfolio.animationConfiguration?.parallaxIntensity ?? 1}
                  onChange={(event) => setPortfolio((current) => ({
                    ...current,
                    animationConfiguration: {
                      ...current.animationConfiguration,
                      parallaxIntensity: Number(event.target.value)
                    }
                  }))}
                  className="mt-3 w-full accent-blue-600"
                />
              </label>
              <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={portfolio.allowIndexing !== false}
                  onChange={(event) => setPortfolio((current) => ({
                    ...current,
                    allowIndexing: event.target.checked
                  }))}
                  className="h-4 w-4 rounded accent-blue-600"
                />
                Allow search engine indexing
              </label>
            </div>
            <TextArea label="Professional summary" name="bio" value={portfolio.bio} onChange={updateField} rows={4} />
            <TextArea label="Skills (comma separated)" value={skillsText} onChange={(e) => setSkillsText(e.target.value)} rows={2} />
            <TextArea label="Projects" value={projectsText} onChange={(e) => setProjectsText(e.target.value)} rows={4} help="One per line: title | description | URL | skill 1, skill 2" />
            <TextArea label="Experience" value={experienceText} onChange={(e) => setExperienceText(e.target.value)} rows={4} help="One per line: role | company | period | description" />
            <TextArea label="Education" value={educationText} onChange={(e) => setEducationText(e.target.value)} rows={3} help="One per line: degree | institution | period | details" />
            <button
              disabled={saving}
              className="rounded-full px-6 py-3 text-sm font-bold transition disabled:cursor-wait disabled:opacity-60"
              style={{ background: theme.accent, color: '#ffffff' }}
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </form>
        )}
      </div>
      {publishedDialogOpen && (
        <PortfolioPublishSuccess
          username={portfolio.username}
          publicUrl={publishedUrl}
          theme={theme}
          onClose={() => setPublishedDialogOpen(false)}
          onUnpublish={unpublishPortfolio}
          unpublishing={unpublishing}
          unpublishError={unpublishError}
        />
      )}
    </section>
  )
}

function TextField({ label, name, value, onChange, ...attributes }) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <input
        {...attributes}
        name={name}
        value={value || ''}
        onChange={onChange}
        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
    </label>
  )
}

function TextArea({ label, name, value, onChange, rows = 3, help }) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      {help && <span className="mt-1 block text-xs font-normal text-slate-500">{help}</span>}
      <textarea
        name={name}
        value={value || ''}
        onChange={onChange}
        rows={rows}
        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
    </label>
  )
}

export default PortfolioBuilderDashboardPage
