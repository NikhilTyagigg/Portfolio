import { useState } from 'react'
import axios from 'axios'

const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  })
  const [status, setStatus] = useState({ type: '', text: '' })
  const [isSending, setIsSending] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((currentData) => ({ ...currentData, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setStatus({ type: '', text: '' })
    setIsSending(true)

    try {
      await axios.post(`${apiBase}/contact`, formData)
      setFormData({ name: '', email: '', subject: '', message: '' })
      setStatus({ type: 'success', text: 'Message sent successfully.' })
    } catch (error) {
      setStatus({
        type: 'error',
        text: error.response?.data?.message || 'Unable to send your message. Please try again.'
      })
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl py-8">
      <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">Contact</p>
        <h2 className="mt-3 text-3xl font-bold text-white">Let&apos;s build something meaningful</h2>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <div className="grid gap-5 md:grid-cols-2">
            <div className={`floating-field ${formData.name ? 'has-value' : ''}`}>
              <input id="contact-name" name="name" value={formData.name} onChange={handleChange} required className="contact-field rounded-xl" type="text" placeholder=" " />
              <label htmlFor="contact-name">Name</label>
            </div>
            <div className={`floating-field ${formData.email ? 'has-value' : ''}`}>
              <input id="contact-email" name="email" value={formData.email} onChange={handleChange} required className="contact-field rounded-xl" type="email" placeholder=" " />
              <label htmlFor="contact-email">Email</label>
            </div>
          </div>
          <div className={`floating-field ${formData.subject ? 'has-value' : ''}`}>
            <input id="contact-subject" name="subject" value={formData.subject} onChange={handleChange} required className="contact-field rounded-xl" type="text" placeholder=" " />
            <label htmlFor="contact-subject">Subject</label>
          </div>
          <div className={`floating-field ${formData.message ? 'has-value' : ''}`}>
            <textarea id="contact-message" name="message" value={formData.message} onChange={handleChange} required className="contact-field min-h-[160px] rounded-xl" placeholder=" " />
            <label htmlFor="contact-message">Message</label>
          </div>
          <button disabled={isSending} className="rounded-full bg-gradient-to-r from-blue-500 to-violet-600 px-6 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">{isSending ? 'Sending...' : 'Send Message'}</button>
          {status.text && <p className={status.type === 'success' ? 'text-sm text-emerald-400' : 'text-sm text-red-400'}>{status.text}</p>}
        </form>
      </div>
    </div>
  )
}

export default ContactPage
