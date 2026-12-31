/* eslint-disable react/prop-types */
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { portfolioBuilderApi, portfolioBuilderTokenKey } from '../lib/portfolioBuilder'

export function RegisterPage() {
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const response = await axios.post(`${portfolioBuilderApi}/auth/register`, form)
      localStorage.setItem(portfolioBuilderTokenKey, response.data.token)
      navigate(response.data.user?.hasGeneratedPortfolio ? '/dashboard' : '/upload', { replace: true })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to create your account. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="mx-auto max-w-xl py-10">
      <div className="soft-card rounded-3xl p-6 sm:p-9">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">Portfolio builder</p>
        <h1 className="mt-3 text-3xl font-bold text-slate-900">Create your account</h1>
        <p className="mt-2 text-slate-600">Next, upload your resume once to automatically generate your cinematic 3D portfolio.</p>
        <form onSubmit={submit} className="mt-7 space-y-4">
          <Field label="Your name" name="name" value={form.name} onChange={setForm} autoComplete="name" required />
          <Field label="Username (your public link)" name="username" value={form.username} onChange={setForm} autoComplete="username" minLength={3} maxLength={30} required />
          <Field label="Email" name="email" type="email" value={form.email} onChange={setForm} autoComplete="email" required />
          <Field label="Password (12 characters minimum)" name="password" type="password" value={form.password} onChange={setForm} autoComplete="new-password" minLength={12} maxLength={128} required />
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button
            disabled={submitting}
            className="w-full rounded-full bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60"
          >
            {submitting ? 'Creating account…' : 'Create account & continue'}
          </button>
        </form>
        <p className="mt-5 text-sm text-slate-600">Already registered? <Link className="font-semibold text-blue-700 hover:underline" to="/login">Sign in</Link></p>
      </div>
    </section>
  )
}

export function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const response = await axios.post(`${portfolioBuilderApi}/auth/login`, form)
      localStorage.setItem(portfolioBuilderTokenKey, response.data.token)
      navigate(response.data.user?.hasGeneratedPortfolio ? '/dashboard' : '/upload', { replace: true })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to sign in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="mx-auto max-w-xl py-10">
      <div className="soft-card rounded-3xl p-6 sm:p-9">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">Portfolio builder</p>
        <h1 className="mt-3 text-3xl font-bold text-slate-900">Welcome back</h1>
        <form onSubmit={submit} className="mt-7 space-y-4">
          <Field label="Email" name="email" type="email" value={form.email} onChange={setForm} autoComplete="email" required />
          <Field label="Password" name="password" type="password" value={form.password} onChange={setForm} autoComplete="current-password" required />
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button
            disabled={submitting}
            className="w-full rounded-full bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60"
          >
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="mt-5 text-sm text-slate-600">New here? <Link className="font-semibold text-blue-700 hover:underline" to="/register">Create an account</Link></p>
      </div>
    </section>
  )
}

function Field({ label, name, value, onChange, type = 'text', ...attributes }) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <input
        {...attributes}
        name={name}
        type={type}
        value={value}
        onChange={(event) => onChange((current) => ({ ...current, [name]: event.target.value }))}
        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
    </label>
  )
}
