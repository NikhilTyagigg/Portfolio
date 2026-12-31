/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import QRCode from 'qrcode'
import {
  FiCheck,
  FiCopy,
  FiDownload,
  FiEdit3,
  FiExternalLink,
  FiEyeOff,
  FiGlobe,
  FiLinkedin,
  FiMessageCircle,
  FiX
} from 'react-icons/fi'

function PublishSuccessModal({
  open,
  onClose,
  publicUrl,
  username,
  name,
  theme,
  onUnpublish,
  unpublishing = false
}) {
  const [copied, setCopied] = useState(false)
  const [qrDataUrl, setQrDataUrl] = useState('')

  useEffect(() => {
    if (!open || !publicUrl) return undefined
    let active = true
    QRCode.toDataURL(publicUrl, {
      width: 512,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' }
    })
      .then((url) => {
        if (active) setQrDataUrl(url)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [open, publicUrl])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      // Fallback ignored gracefully
    }
  }

  const handleDownloadQr = () => {
    if (!qrDataUrl) return
    const link = document.createElement('a')
    link.href = qrDataUrl
    link.download = `${username || 'portfolio'}-qr-code.png`
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  const shareText = `Check out ${name ? `${name}'s` : 'my'} interactive 3D portfolio:`
  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(publicUrl)}`
  const whatsAppUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${publicUrl}`)}`

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[140] flex items-center justify-center overflow-y-auto p-4 sm:p-6"
          style={{ background: 'rgba(15, 23, 42, 0.42)', backdropFilter: 'blur(10px)' }}
          role="dialog"
          aria-modal="true"
          aria-label="Portfolio published"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="pb-glass-strong relative w-full max-w-xl rounded-[2.25rem] p-7 text-center sm:p-9"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close publishing dialog"
              className="absolute right-5 top-5 rounded-full p-2 transition hover:bg-slate-100"
              style={{ color: '#64748b' }}
            >
              <FiX className="text-lg" />
            </button>

            <div className="mx-auto inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.18em]" style={{ background: 'rgba(16,185,129,0.14)', color: '#047857' }}>
              <span className="h-2 w-2 rounded-full" style={{ background: '#10b981' }} />
              PUBLISHED
            </div>

            <h2 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl" style={{ color: '#0f172a' }}>
              Congratulations! Your portfolio is live.
            </h2>
            <p className="mt-2 text-sm leading-6" style={{ color: '#475569' }}>
              Your personalized 3D website is now publicly accessible worldwide on your permanent URL.
            </p>

            {/* Public URL Bar */}
            <div className="mt-6 flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left">
              <span className="truncate text-xs font-semibold sm:text-sm" style={{ color: theme?.accentText || '#1d4ed8' }}>
                {publicUrl}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition"
                style={{
                  background: copied ? 'rgba(16,185,129,0.14)' : (theme?.accentSoft || 'rgba(37,99,235,0.1)'),
                  color: copied ? '#059669' : (theme?.accentText || '#1d4ed8')
                }}
              >
                {copied ? <FiCheck /> : <FiCopy />}
                {copied ? 'Copied' : 'Copy Link'}
              </button>
            </div>

            {/* QR Code Preview */}
            {qrDataUrl && (
              <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white/90 p-4">
                <img
                  src={qrDataUrl}
                  alt={`QR code for ${publicUrl}`}
                  className="h-28 w-28 rounded-xl border border-slate-100"
                />
                <button
                  type="button"
                  onClick={handleDownloadQr}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold underline underline-offset-4 transition hover:opacity-75"
                  style={{ color: theme?.accentText || '#1d4ed8' }}
                >
                  <FiDownload /> Download Portfolio QR Code
                </button>
              </div>
            )}

            {/* Primary CTA */}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <a
                href={publicUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold shadow-lg transition hover:-translate-y-0.5"
                style={{
                  background: `linear-gradient(135deg, ${theme?.accent || '#2563eb'}, ${theme?.accent2 || '#4f46e5'})`,
                  color: '#ffffff'
                }}
              >
                <FiGlobe /> Open Live Website <FiExternalLink />
              </a>
              <Link
                to="/dashboard"
                onClick={onClose}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold transition hover:bg-slate-50"
                style={{ color: '#334155' }}
              >
                <FiEdit3 /> Edit Portfolio
              </Link>
            </div>

            {/* Social Share Row */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 border-t border-slate-200/80 pt-5">
              <a
                href={linkedInUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition hover:-translate-y-0.5"
                style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' }}
              >
                <FiLinkedin /> Share on LinkedIn
              </a>
              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition hover:-translate-y-0.5"
                style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0' }}
              >
                <FiMessageCircle /> Share on WhatsApp
              </a>
              {onUnpublish && (
                <button
                  type="button"
                  disabled={unpublishing}
                  onClick={onUnpublish}
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition hover:bg-red-50 disabled:opacity-50"
                  style={{ color: '#b91c1c', border: '1px solid rgba(239,68,68,0.28)' }}
                >
                  <FiEyeOff /> {unpublishing ? 'Unpublishing…' : 'Unpublish Portfolio'}
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default PublishSuccessModal
