/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import QRCode from 'qrcode'
import { FiCheck, FiCopy, FiExternalLink, FiGlobe, FiX } from 'react-icons/fi'

function PortfolioPublishSuccess({
  username,
  publicUrl,
  theme,
  onClose,
  onUnpublish,
  unpublishing = false,
  unpublishError = ''
}) {
  const [qrCode, setQrCode] = useState('')
  const [qrError, setQrError] = useState('')
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState('')
  const liveUrl = publicUrl || `${window.location.origin}/portfolio/${encodeURIComponent(username)}`

  useEffect(() => {
    let active = true
    setQrError('')
    QRCode.toDataURL(liveUrl, { width: 320, margin: 2, errorCorrectionLevel: 'M' })
      .then((dataUrl) => {
        if (active) setQrCode(dataUrl)
      })
      .catch(() => {
        if (active) setQrError('QR code could not be generated. You can still share the portfolio link.')
      })
    return () => {
      active = false
    }
  }, [liveUrl])

  const copyLink = async () => {
    setCopyError('')
    try {
      await navigator.clipboard.writeText(liveUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopyError('Clipboard access is unavailable. Select and copy the URL below.')
    }
  }

  const shareText = encodeURIComponent(`Check out my portfolio: ${liveUrl}`)

  return (
    <div
      className="fixed inset-0 z-[140] flex items-center justify-center overflow-y-auto p-4 sm:p-6"
      style={{ background: 'rgba(15, 23, 42, 0.42)', backdropFilter: 'blur(8px)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="portfolio-published-title"
    >
      <section className="pb-glass-strong relative my-auto w-full max-w-xl rounded-[2rem] p-6 text-center sm:p-9">
        {onClose && (
          <button
            type="button"
            aria-label="Close publishing details"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full p-2 hover:bg-slate-100"
            style={{ color: '#64748b' }}
          >
            <FiX />
          </button>
        )}

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl text-3xl" style={{ background: 'rgba(16,185,129,0.14)', color: '#059669' }}>
          <FiGlobe />
        </div>
        <h2 id="portfolio-published-title" className="mt-5 text-2xl font-extrabold" style={{ color: '#0f172a' }}>
          Congratulations! Your portfolio is live.
        </h2>
        <p className="mt-2 text-sm font-semibold" style={{ color: '#047857' }}>
          <FiCheck className="mr-1 inline" /> Publishing status: PUBLISHED
        </p>

        <label className="mt-5 block text-left text-xs font-semibold" style={{ color: '#475569' }}>
          Public portfolio URL
          <input
            readOnly
            value={liveUrl}
            onFocus={(event) => event.target.select()}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs sm:text-sm"
          />
        </label>
        {copyError && <p role="alert" className="mt-2 text-xs text-amber-700">{copyError}</p>}
        {unpublishError && <p role="alert" className="mt-2 text-xs text-red-700">{unpublishError}</p>}

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <a
            href={liveUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold text-white"
            style={{ background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})` }}
          >
            Open Live Website <FiExternalLink />
          </a>
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold"
            style={{ color: '#334155' }}
          >
            {copied ? <FiCheck /> : <FiCopy />} {copied ? 'Copied' : 'Copy Link'}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(liveUrl)}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold"
            style={{ color: '#334155' }}
          >
            Share on LinkedIn
          </a>
          <a
            href={`https://api.whatsapp.com/send?text=${shareText}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold"
            style={{ color: '#334155' }}
          >
            Share on WhatsApp
          </a>
          {qrCode && (
            <a
              href={qrCode}
              download={`${username}-portfolio-qr.png`}
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold"
              style={{ color: '#334155' }}
            >
              Download Portfolio QR Code
            </a>
          )}
          {onUnpublish && (
            <button
              type="button"
              disabled={unpublishing}
              onClick={onUnpublish}
              className="rounded-full border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-60"
            >
              {unpublishing ? 'Unpublishing…' : 'Unpublish Portfolio'}
            </button>
          )}
        </div>
        {qrError && <p role="alert" className="mt-2 text-xs text-amber-700">{qrError}</p>}
        {qrCode && <img src={qrCode} alt={`QR code for ${username}'s live portfolio`} className="mx-auto mt-5 h-32 w-32 rounded-xl border border-slate-200 bg-white p-2" />}

        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            to="/dashboard?edit=true"
            className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold"
            style={{ color: '#334155' }}
          >
            Edit Portfolio
          </Link>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-5 py-2.5 text-sm font-semibold"
              style={{ background: theme.accentSoft, color: theme.accentText }}
            >
              Done
            </button>
          )}
        </div>
      </section>
    </div>
  )
}

export default PortfolioPublishSuccess
