/* eslint-disable react/prop-types */
import { useEffect } from 'react'
import { portfolioBuilderApi } from '../../lib/portfolioBuilder'
import { getInitials, safeExternalUrl } from '../../lib/portfolioThemes'

const setMeta = (selector, attr, key, content) => {
  let el = document.head.querySelector(selector)
  const created = !el
  const previousContent = el?.getAttribute('content')
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
  return () => {
    if (created) el.remove()
    else if (previousContent === null) el.removeAttribute('content')
    else el.setAttribute('content', previousContent)
  }
}

const setLink = (rel, href, extra = {}) => {
  let el = document.head.querySelector(`link[rel="${rel}"]`)
  const created = !el
  const previousAttributes = el
    ? Object.fromEntries(['href', 'type'].map((attribute) => [attribute, el.getAttribute(attribute)]))
    : {}
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
  Object.entries(extra).forEach(([k, v]) => el.setAttribute(k, v))
  return () => {
    if (created) {
      el.remove()
      return
    }
    Object.entries(previousAttributes).forEach(([attribute, value]) => {
      if (value === null) el.removeAttribute(attribute)
      else el.setAttribute(attribute, value)
    })
  }
}

function PortfolioSeoHead({ portfolio, theme }) {
  useEffect(() => {
    if (!portfolio?.name) return undefined

    const prevTitle = document.title
    const title = `${portfolio.name} — ${portfolio.headline || theme.label}`
    const description = (
      portfolio.bio
      || `${portfolio.name} — ${portfolio.headline || theme.label}. Explore projects, skills, and experience.`
    ).slice(0, 160)
    const slug = portfolio.portfolioSlug || portfolio.username
    const canonicalUrl = `${window.location.origin}/portfolio/${slug}`
    const ogImageUrl = `${portfolioBuilderApi}/portfolio/${encodeURIComponent(slug)}/og-image?v=${portfolio.publishedVersion || 1}`
    const robots = portfolio.allowIndexing !== false ? 'index, follow' : 'noindex, nofollow'
    const initials = getInitials(portfolio.name)
    const faviconSvg = `data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${theme.accent}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="26" fill="#fff">${initials}</text></svg>`
    )}`

    const restoreHead = []
    document.title = title
    restoreHead.push(setMeta('meta[name="description"]', 'name', 'description', description))
    restoreHead.push(setMeta('meta[name="robots"]', 'name', 'robots', robots))
    restoreHead.push(setMeta('meta[property="og:type"]', 'property', 'og:type', 'profile'))
    restoreHead.push(setMeta('meta[property="og:title"]', 'property', 'og:title', title))
    restoreHead.push(setMeta('meta[property="og:description"]', 'property', 'og:description', description))
    restoreHead.push(setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl))
    restoreHead.push(setMeta('meta[property="og:image"]', 'property', 'og:image', ogImageUrl))
    restoreHead.push(setMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image'))
    restoreHead.push(setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title))
    restoreHead.push(setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description))
    restoreHead.push(setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', ogImageUrl))
    restoreHead.push(setLink('canonical', canonicalUrl))
    restoreHead.push(setLink('icon', faviconSvg, { type: 'image/svg+xml' }))

    const sameAs = [
      portfolio.github,
      portfolio.linkedin,
      portfolio.website,
      ...(portfolio.otherLinks || []).map((link) => link.url)
    ]
      .map(safeExternalUrl)
      .filter(Boolean)

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: portfolio.name,
      jobTitle: portfolio.headline || theme.label,
      description,
      url: canonicalUrl,
      ...(portfolio.contactEmail ? { email: `mailto:${portfolio.contactEmail}` } : {}),
      ...(portfolio.location ? { address: { '@type': 'PostalAddress', addressLocality: portfolio.location } } : {}),
      ...(portfolio.skills?.length ? { knowsAbout: portfolio.skills.slice(0, 15) } : {}),
      ...(sameAs.length ? { sameAs } : {})
    }

    const scriptId = 'pb-json-ld'
    let script = document.getElementById(scriptId)
    if (!script) {
      script = document.createElement('script')
      script.id = scriptId
      script.type = 'application/ld+json'
      document.head.appendChild(script)
    }
    script.textContent = JSON.stringify(jsonLd)

    return () => {
      document.title = prevTitle
      restoreHead.reverse().forEach((restore) => restore())
      const existingScript = document.getElementById(scriptId)
      if (existingScript) existingScript.remove()
    }
  }, [portfolio, theme])

  return null
}

export default PortfolioSeoHead
