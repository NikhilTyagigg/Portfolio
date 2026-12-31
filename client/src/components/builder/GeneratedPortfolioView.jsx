/* eslint-disable react/prop-types */
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion'
import {
  FiArrowDown,
  FiArrowUpRight,
  FiAward,
  FiBriefcase,
  FiCode,
  FiDownload,
  FiExternalLink,
  FiGithub,
  FiGlobe,
  FiLinkedin,
  FiMail,
  FiMapPin,
  FiPhone,
  FiStar
} from 'react-icons/fi'
import { portfolioBuilderApi } from '../../lib/portfolioBuilder'
import { getInitials, safeExternalUrl } from '../../lib/portfolioThemes'
import PortfolioHeroScene3D from './PortfolioHeroScene3D'

const PortfolioScrollAnimationsContext = createContext(true)

function CinematicReveal({ children, className = '', delay = 0, y = 28 }) {
  const enabled = useContext(PortfolioScrollAnimationsContext)
  if (!enabled) return <div className={className}>{children}</div>

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: 0.72, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

function ProjectShowcaseCard({ project, index, theme }) {
  const scrollAnimations = useContext(PortfolioScrollAnimationsContext)
  const cardRef = useRef(null)
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const springRx = useSpring(rx, { stiffness: 180, damping: 20 })
  const springRy = useSpring(ry, { stiffness: 180, damping: 20 })
  const href = safeExternalUrl(project.url)

  const handleMove = (event) => {
    const rect = cardRef.current?.getBoundingClientRect()
    if (!rect) return
    const px = (event.clientX - rect.left) / rect.width - 0.5
    const py = (event.clientY - rect.top) / rect.height - 0.5
    ry.set(px * 8)
    rx.set(py * -8)
  }

  const reset = () => {
    rx.set(0)
    ry.set(0)
  }

  return (
    <motion.article
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      initial={scrollAnimations ? { opacity: 0, y: 40, rotateX: 8 } : false}
      whileInView={scrollAnimations ? { opacity: 1, y: 0, rotateX: 0 } : undefined}
      viewport={scrollAnimations ? { once: true, amount: 0.15 } : undefined}
      transition={scrollAnimations ? { duration: 0.75, delay: (index % 2) * 0.08, ease: [0.22, 1, 0.36, 1] } : undefined}
      style={{
        rotateX: springRx,
        rotateY: springRy,
        transformPerspective: 1000,
        background: theme.surface,
        border: `1px solid ${theme.border}`
      }}
      className="pb-glass group flex h-full flex-col justify-between rounded-[2rem] p-7 transition-shadow duration-300 hover:shadow-2xl sm:p-8"
    >
      <div>
        <div className="flex items-start justify-between gap-4">
          <span
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl text-xs font-extrabold"
            style={{ background: theme.accentSoft, color: theme.accentText }}
          >
            {String(index + 1).padStart(2, '0')}
          </span>
          {href && (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open ${project.title}`}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              style={{ background: theme.accentSoft, color: theme.accentText }}
            >
              <FiArrowUpRight className="text-lg" />
            </a>
          )}
        </div>

        <h3 className="mt-5 text-2xl font-bold tracking-tight" style={{ color: theme.ink }}>
          {project.title}
        </h3>

        {project.description && (
          <p className="mt-3 whitespace-pre-line text-sm leading-7 sm:text-[15px]" style={{ color: theme.muted }}>
            {project.description}
          </p>
        )}
      </div>

      <div className="mt-6">
        {project.techStack?.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {project.techStack.map((tech) => (
              <span
                key={tech}
                className="rounded-full px-3 py-1 text-xs font-semibold"
                style={{ background: theme.accentSoft, color: theme.accentText }}
              >
                {tech}
              </span>
            ))}
          </div>
        )}

        {href && (
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex items-center gap-2 text-sm font-bold transition hover:opacity-75"
            style={{ color: theme.accentText }}
          >
            View project <FiExternalLink />
          </a>
        )}
      </div>
    </motion.article>
  )
}

function StickyChapterHeader({ eyebrow, title, subtitle, theme }) {
  return (
    <div className="lg:sticky lg:top-28 lg:self-start">
      <p
        className="text-xs font-bold uppercase tracking-[0.24em]"
        style={{ color: theme.accentText }}
      >
        {eyebrow}
      </p>
      <h2
        className="mt-3 text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl lg:text-[2.75rem]"
        style={{ color: theme.ink, lineHeight: 1.08 }}
      >
        {title}
      </h2>
      {subtitle && (
        <p className="mt-4 max-w-sm text-sm leading-7 sm:text-base" style={{ color: theme.muted }}>
          {subtitle}
        </p>
      )}
      <div
        className="mt-6 h-1 w-16 rounded-full"
        style={{ background: `linear-gradient(90deg, ${theme.accent}, ${theme.accent2})` }}
      />
    </div>
  )
}

function GeneratedPortfolioView({ portfolio, theme }) {
  const animationConfiguration = portfolio.animationConfiguration || {}
  const scrollAnimations = animationConfiguration.scrollAnimations !== false
  const sceneEnabled = animationConfiguration.sceneEnabled !== false
  const parallaxIntensity = scrollAnimations
    ? Math.min(2, Math.max(0, Number(animationConfiguration.parallaxIntensity ?? 1)))
    : 0
  const heroRef = useRef(null)
  const pointerRef = useRef({ x: 0, y: 0 })
  const scrollProgressRef = useRef(0)
  const [navSolid, setNavSolid] = useState(false)

  const { scrollYProgress: pageProgress } = useScroll()
  const smoothPageProgress = useSpring(pageProgress, { stiffness: 120, damping: 24, restDelta: 0.001 })

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start']
  })

  const heroContentY = useTransform(heroScroll, [0, 1], [0, 95 * parallaxIntensity])
  const heroContentOpacity = useTransform(heroScroll, [0, 0.72], [1, scrollAnimations ? 0 : 1])
  const heroSceneScale = useTransform(heroScroll, [0, 1], [1, 1 + (0.18 * parallaxIntensity)])
  const heroSceneY = useTransform(heroScroll, [0, 1], [0, -60 * parallaxIntensity])

  useEffect(() => {
    const unsubHero = heroScroll.on('change', (val) => {
      scrollProgressRef.current = val
    })
    const unsubPage = pageProgress.on('change', (val) => {
      setNavSolid(val > 0.03)
    })
    return () => {
      unsubHero()
      unsubPage()
    }
  }, [heroScroll, pageProgress])

  const initials = getInitials(portfolio.name)
  const resumeDownloadUrl = portfolio.hasResumeDownload
    ? `${portfolioBuilderApi}/portfolio/${encodeURIComponent(portfolio.username)}/resume`
    : ''

  const hasAbout = Boolean(portfolio.bio || portfolio.primaryExpertise || portfolio.industry || portfolio.experienceLevel)
  const hasSkills = portfolio.skills?.length > 0
  const hasProjects = portfolio.projects?.length > 0
  const hasExperience = portfolio.experience?.length > 0
  const hasEducation = portfolio.education?.length > 0
  const hasCertifications = portfolio.certifications?.length > 0
  const hasAchievements = portfolio.achievements?.length > 0

  const socialLinks = useMemo(() => {
    const list = []
    const gh = safeExternalUrl(portfolio.github)
    const li = safeExternalUrl(portfolio.linkedin)
    const web = safeExternalUrl(portfolio.website)
    if (gh) list.push({ label: 'GitHub', href: gh, icon: FiGithub })
    if (li) list.push({ label: 'LinkedIn', href: li, icon: FiLinkedin })
    if (web) list.push({ label: 'Website', href: web, icon: FiGlobe })
    for (const extra of portfolio.otherLinks || []) {
      const href = safeExternalUrl(extra.url)
      if (href) list.push({ label: extra.label || 'Link', href, icon: FiExternalLink })
    }
    return list
  }, [portfolio])

  const hasContact = Boolean(portfolio.contactEmail || portfolio.phone || portfolio.location || socialLinks.length > 0)

  const navSections = useMemo(() => {
    const items = []
    if (hasAbout) items.push({ id: 'about', label: 'About' })
    if (hasExperience) items.push({ id: 'experience', label: 'Experience' })
    if (hasProjects) items.push({ id: 'projects', label: 'Projects' })
    if (hasSkills) items.push({ id: 'skills', label: 'Skills' })
    if (hasEducation) items.push({ id: 'education', label: 'Education' })
    if (hasCertifications || hasAchievements) items.push({ id: 'recognition', label: 'Recognition' })
    if (hasContact) items.push({ id: 'contact', label: 'Contact' })
    return items
  }, [hasAbout, hasExperience, hasProjects, hasSkills, hasEducation, hasCertifications, hasAchievements, hasContact])

  const handleHeroPointer = (event) => {
    const rect = heroRef.current?.getBoundingClientRect()
    if (!rect) return
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2
    pointerRef.current = { x, y }
  }

  const scrollToSection = (id) => {
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const introSummary = portfolio.bio
    ? (portfolio.bio.length > 220 ? `${portfolio.bio.slice(0, 220).trimEnd()}…` : portfolio.bio)
    : ''

  return (
    <PortfolioScrollAnimationsContext.Provider value={scrollAnimations}>
    <div
      className="pb-root"
      style={{
        background: theme.bg,
        color: theme.ink,
        '--pb-surface': theme.surface,
        '--pb-border': theme.border,
        '--pb-grid': theme.gridTint
      }}
    >
      {/* Top Cinematic Scroll Progress Rail */}
      <motion.div
        className="fixed left-0 right-0 top-0 z-50 h-[3px] origin-left"
        style={{
          scaleX: smoothPageProgress,
          background: `linear-gradient(90deg, ${theme.accent}, ${theme.accent2})`
        }}
      />

      {/* Minimal Floating Portfolio Navigation */}
      <header
        className="fixed left-0 right-0 top-0 z-40 px-4 py-3.5 transition-all duration-300 sm:px-8"
        style={{
          background: navSolid ? 'rgba(255,255,255,0.78)' : 'transparent',
          backdropFilter: navSolid ? 'blur(18px)' : 'none',
          borderBottom: navSolid ? `1px solid ${theme.border}` : '1px solid transparent'
        }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-3 text-left"
          >
            <span
              className="flex h-10 w-10 items-center justify-center rounded-2xl text-xs font-extrabold tracking-[-0.06em]"
              style={{
                background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
                color: '#ffffff',
                boxShadow: `0 8px 20px ${theme.accentSoft}`
              }}
            >
              {initials}
            </span>
            <span className="hidden sm:block">
              <span className="block text-xs font-bold uppercase tracking-[0.16em]" style={{ color: theme.ink }}>
                {portfolio.name}
              </span>
              <span className="block text-[11px] font-medium" style={{ color: theme.muted }}>
                {portfolio.headline || theme.label}
              </span>
            </span>
          </button>

          <nav className="hidden items-center gap-1 rounded-full px-2 py-1.5 lg:flex" style={{ background: 'rgba(255,255,255,0.68)', border: `1px solid ${theme.border}` }} aria-label="Portfolio sections">
            {navSections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => scrollToSection(sec.id)}
                className="rounded-full px-3.5 py-1.5 text-xs font-semibold transition hover:opacity-100"
                style={{ color: theme.muted }}
              >
                {sec.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {resumeDownloadUrl && (
              <a
                href={resumeDownloadUrl}
                className="hidden items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition hover:-translate-y-0.5 sm:inline-flex"
                style={{
                  background: 'rgba(255,255,255,0.86)',
                  color: theme.ink,
                  border: `1px solid ${theme.border}`
                }}
              >
                <FiDownload /> Resume
              </a>
            )}
            {hasContact && (
              <button
                type="button"
                onClick={() => scrollToSection('contact')}
                className="rounded-full px-4 py-2 text-xs font-bold transition hover:-translate-y-0.5"
                style={{
                  background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
                  color: '#ffffff'
                }}
              >
                Contact
              </button>
            )}
          </div>
        </div>
      </header>

      {/* SECTION 1: PREMIUM FULL-SCREEN 3D HERO */}
      <section
        ref={heroRef}
        onMouseMove={handleHeroPointer}
        className="relative flex min-h-screen items-center overflow-hidden pt-24 pb-16"
        style={{ background: theme.bg }}
      >
        {/* Animated Gradient Lighting */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: theme.heroGradient }}
          animate={{ opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div aria-hidden="true" className="pb-grid-overlay pointer-events-none absolute inset-0" />

        {/* Interactive Full-Bleed 3D Background on Right / Behind Mobile */}
        {sceneEnabled && (
          <motion.div
            style={{ scale: heroSceneScale, y: heroSceneY }}
            className="pointer-events-none absolute inset-0 z-0 opacity-45 lg:left-[42%] lg:right-0 lg:opacity-100"
          >
            <PortfolioHeroScene3D
              theme={theme}
              skills={portfolio.skills}
              pointerRef={pointerRef}
              scrollProgressRef={scrollProgressRef}
            />
          </motion.div>
        )}

        {/* Hero Copy Layer */}
        <motion.div
          style={{ y: heroContentY, opacity: heroContentOpacity }}
          className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 px-5 sm:px-8 lg:grid-cols-12"
        >
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex flex-wrap items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em]"
              style={{
                background: 'rgba(255,255,255,0.85)',
                color: theme.accentText,
                border: `1px solid ${theme.border}`
              }}
            >
              <span>{theme.tagline}</span>
              {portfolio.experienceLevel && (
                <>
                  <span style={{ opacity: 0.4 }}>·</span>
                  <span>{portfolio.experienceLevel}</span>
                </>
              )}
            </motion.div>

            {safeExternalUrl(portfolio.profilePicture) && (
              <img
                src={safeExternalUrl(portfolio.profilePicture)}
                alt={`${portfolio.name} profile`}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="mb-5 h-20 w-20 rounded-3xl border-2 border-white object-cover shadow-lg sm:h-24 sm:w-24"
              />
            )}
            <motion.h1
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 text-5xl font-black tracking-[-0.055em] sm:text-6xl lg:text-7xl"
              style={{ color: theme.ink, lineHeight: 0.98 }}
            >
              {portfolio.name}
            </motion.h1>

            {portfolio.headline && (
              <motion.p
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                className="mt-4 text-xl font-semibold tracking-tight sm:text-2xl lg:text-[1.75rem]"
                style={{
                  backgroundImage: `linear-gradient(120deg, ${theme.accent}, ${theme.accent2})`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent'
                }}
              >
                {portfolio.headline}
              </motion.p>
            )}

            {introSummary && (
              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
                className="mt-5 max-w-xl text-base leading-7 sm:text-lg"
                style={{ color: theme.muted }}
              >
                {introSummary}
              </motion.p>
            )}

            {portfolio.location && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.36, duration: 0.6 }}
                className="mt-4 inline-flex items-center gap-2 text-sm font-medium"
                style={{ color: theme.muted }}
              >
                <FiMapPin style={{ color: theme.accent }} />
                {portfolio.location}
              </motion.p>
            )}

            {/* Hero CTA Row */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.42, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              {hasProjects && (
                <button
                  type="button"
                  onClick={() => scrollToSection('projects')}
                  className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl"
                  style={{
                    background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
                    color: '#ffffff',
                    boxShadow: `0 14px 32px ${theme.accentSoft}`
                  }}
                >
                  View Projects <FiArrowDown />
                </button>
              )}

              {resumeDownloadUrl && (
                <a
                  href={resumeDownloadUrl}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold transition hover:-translate-y-0.5"
                  style={{
                    background: 'rgba(255,255,255,0.9)',
                    color: theme.ink,
                    border: `1px solid ${theme.border}`
                  }}
                >
                  <FiDownload style={{ color: theme.accent }} />
                  Download Resume
                </a>
              )}

              {hasContact && (
                <button
                  type="button"
                  onClick={() => scrollToSection('contact')}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold transition hover:-translate-y-0.5"
                  style={{
                    background: theme.accentSoft,
                    color: theme.accentText,
                    border: `1px solid ${theme.border}`
                  }}
                >
                  <FiMail /> Contact Me
                </button>
              )}
            </motion.div>
          </div>
        </motion.div>

        {/* Scroll Cue */}
        <motion.button
          type="button"
          onClick={() => scrollToSection(navSections[0]?.id || 'about')}
          aria-label="Scroll down"
          className="absolute bottom-7 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] md:flex"
          style={{ color: theme.muted }}
          animate={{ y: [0, 7, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <span>Scroll to explore</span>
          <FiArrowDown />
        </motion.button>
      </section>

      {/* SECTION 2: ABOUT & PROFESSIONAL PROFILE */}
      {hasAbout && (
        <section
          id="about"
          className="relative py-24 sm:py-32"
          style={{ background: theme.sectionBand }}
        >
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <StickyChapterHeader
                eyebrow="Overview"
                title="About & Expertise"
                subtitle={portfolio.industry ? `${portfolio.industry} specialist` : 'Profile derived strictly from resume data.'}
                theme={theme}
              />
            </div>

            <div className="space-y-6 lg:col-span-8">
              {portfolio.bio && (
                <CinematicReveal>
                  <div className="pb-glass rounded-[2rem] p-8 sm:p-10">
                    <p className="whitespace-pre-line text-lg leading-8 sm:text-xl sm:leading-9" style={{ color: theme.ink }}>
                      {portfolio.bio}
                    </p>
                  </div>
                </CinematicReveal>
              )}

              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  { label: 'Focus', value: portfolio.professionLabel || theme.label },
                  { label: 'Industry', value: portfolio.industry },
                  { label: 'Level', value: portfolio.experienceLevel }
                ]
                  .filter((item) => Boolean(item.value))
                  .map((item, idx) => (
                    <CinematicReveal key={item.label} delay={idx * 0.08}>
                      <div className="pb-glass rounded-3xl p-6">
                        <p className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: theme.muted }}>
                          {item.label}
                        </p>
                        <p className="mt-2 text-lg font-extrabold" style={{ color: theme.ink }}>
                          {item.value}
                        </p>
                      </div>
                    </CinematicReveal>
                  ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 3: EXPERIENCE (STICKY STORYTELLING TIMELINE) */}
      {hasExperience && (
        <section
          id="experience"
          className="relative py-24 sm:py-32"
          style={{ background: theme.bg }}
        >
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <StickyChapterHeader
                eyebrow="Career"
                title="Work Experience"
                subtitle="Roles, organizations, and responsibilities documented directly in the resume."
                theme={theme}
              />
            </div>

            <div className="relative space-y-6 lg:col-span-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-4 left-5 top-4 hidden w-[2px] sm:block"
                style={{ background: `linear-gradient(180deg, ${theme.accent}, ${theme.accent2}, transparent)` }}
              />

              {portfolio.experience.map((item, idx) => (
                <CinematicReveal key={`${item.role}-${item.company}-${idx}`} delay={idx * 0.06}>
                  <div className="relative sm:pl-14">
                    <span
                      aria-hidden="true"
                      className="hidden h-10 w-10 items-center justify-center rounded-2xl sm:absolute sm:left-0 sm:top-6 sm:flex"
                      style={{
                        background: theme.surfaceSolid,
                        color: theme.accent,
                        border: `1px solid ${theme.border}`,
                        boxShadow: `0 10px 24px ${theme.accentSoft}`
                      }}
                    >
                      <FiBriefcase />
                    </span>

                    <div className="pb-glass rounded-[2rem] p-7 sm:p-8">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-xl font-bold sm:text-2xl" style={{ color: theme.ink }}>
                          {item.role}
                        </h3>
                        {item.period && (
                          <span
                            className="rounded-full px-3.5 py-1 text-xs font-bold"
                            style={{ background: theme.accentSoft, color: theme.accentText }}
                          >
                            {item.period}
                          </span>
                        )}
                      </div>
                      {item.company && (
                        <p className="mt-1.5 text-sm font-semibold sm:text-base" style={{ color: theme.accentText }}>
                          {item.company}
                        </p>
                      )}
                      {item.description && (
                        <p className="mt-4 whitespace-pre-line text-sm leading-7 sm:text-[15px]" style={{ color: theme.muted }}>
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                </CinematicReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 4: INTERACTIVE PROJECTS SHOWCASE */}
      {hasProjects && (
        <section
          id="projects"
          className="relative py-24 sm:py-32"
          style={{ background: theme.sectionBand }}
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <CinematicReveal className="mb-14 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.24em]" style={{ color: theme.accentText }}>
                Selected Work
              </p>
              <h2
                className="mt-3 text-3xl font-extrabold tracking-[-0.03em] sm:text-5xl"
                style={{ color: theme.ink, lineHeight: 1.05 }}
              >
                Featured Projects
              </h2>
            </CinematicReveal>

            <div className="pb-perspective grid gap-6 md:grid-cols-2">
              {portfolio.projects.map((project, idx) => (
                <ProjectShowcaseCard
                  key={`${project.title}-${idx}`}
                  project={project}
                  index={idx}
                  theme={theme}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 5: SKILLS CONSTELLATION */}
      {hasSkills && (
        <section
          id="skills"
          className="relative py-24 sm:py-32"
          style={{ background: theme.bg }}
        >
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <StickyChapterHeader
                eyebrow="Capabilities"
                title="Skills & Stack"
                subtitle="Technical and professional tools extracted from the resume."
                theme={theme}
              />
            </div>

            <div className="lg:col-span-8">
              <div className="pb-glass rounded-[2rem] p-7 sm:p-10">
                <div className="flex flex-wrap gap-3">
                  {portfolio.skills.map((skill, idx) => (
                    <motion.span
                      key={`${skill}-${idx}`}
                      initial={scrollAnimations ? { opacity: 0, scale: 0.88, y: 12 } : false}
                      whileInView={scrollAnimations ? { opacity: 1, scale: 1, y: 0 } : undefined}
                      viewport={scrollAnimations ? { once: true, amount: 0.2 } : undefined}
                      transition={scrollAnimations ? { duration: 0.42, delay: Math.min(idx * 0.025, 0.5) } : undefined}
                      whileHover={{ y: -3, scale: 1.04 }}
                      className="inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold shadow-sm"
                      style={{
                        background: idx < 5 ? theme.accentSoft : theme.surfaceSolid,
                        color: idx < 5 ? theme.accentText : theme.ink,
                        border: `1px solid ${theme.border}`
                      }}
                    >
                      <FiCode className="text-xs opacity-70" />
                      {skill}
                    </motion.span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 6: EDUCATION TIMELINE */}
      {hasEducation && (
        <section
          id="education"
          className="relative py-24 sm:py-32"
          style={{ background: theme.sectionBand }}
        >
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <StickyChapterHeader
                eyebrow="Foundation"
                title="Education"
                subtitle="Academic qualifications and coursework."
                theme={theme}
              />
            </div>

            <div className="space-y-5 lg:col-span-8">
              {portfolio.education.map((item, idx) => (
                <CinematicReveal key={`${item.degree}-${idx}`} delay={idx * 0.06}>
                  <div className="pb-glass rounded-[2rem] p-7 sm:p-8">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-xl font-bold" style={{ color: theme.ink }}>{item.degree}</h3>
                      {item.period && (
                        <span className="text-xs font-bold uppercase tracking-[0.16em]" style={{ color: theme.accentText }}>
                          {item.period}
                        </span>
                      )}
                    </div>
                    {item.institution && (
                      <p className="mt-1.5 text-sm font-semibold" style={{ color: theme.muted }}>{item.institution}</p>
                    )}
                    {item.details && (
                      <p className="mt-3 text-sm leading-7" style={{ color: theme.muted }}>{item.details}</p>
                    )}
                  </div>
                </CinematicReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 7: CERTIFICATIONS & ACHIEVEMENTS */}
      {(hasCertifications || hasAchievements) && (
        <section
          id="recognition"
          className="relative py-24 sm:py-32"
          style={{ background: theme.bg }}
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <CinematicReveal className="mb-12 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.24em]" style={{ color: theme.accentText }}>
                Credentials
              </p>
              <h2
                className="mt-3 text-3xl font-extrabold tracking-[-0.03em] sm:text-5xl"
                style={{ color: theme.ink }}
              >
                {hasCertifications && hasAchievements ? 'Certifications & Achievements' : hasCertifications ? 'Certifications' : 'Achievements'}
              </h2>
            </CinematicReveal>

            <div className="grid gap-6 lg:grid-cols-2">
              {hasCertifications && (
                <div className="space-y-4">
                  {portfolio.certifications.map((cert, idx) => (
                    <CinematicReveal key={`${cert.name}-${idx}`} delay={idx * 0.05}>
                      <div className="pb-glass flex items-start gap-4 rounded-3xl p-6">
                        <span
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                          style={{ background: theme.accentSoft, color: theme.accentText }}
                        >
                          <FiAward className="text-lg" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-base font-bold" style={{ color: theme.ink }}>{cert.name}</h3>
                          {(cert.issuer || cert.year) && (
                            <p className="mt-1 text-sm" style={{ color: theme.muted }}>
                              {[cert.issuer, cert.year].filter(Boolean).join(' · ')}
                            </p>
                          )}
                        </div>
                      </div>
                    </CinematicReveal>
                  ))}
                </div>
              )}

              {hasAchievements && (
                <div className="space-y-4">
                  {portfolio.achievements.map((achievement, idx) => (
                    <CinematicReveal key={`${idx}-${achievement.slice(0, 12)}`} delay={idx * 0.05}>
                      <div className="pb-glass flex items-start gap-4 rounded-3xl p-6">
                        <span
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                          style={{ background: theme.accentSoft, color: theme.accentText }}
                        >
                          <FiStar className="text-lg" />
                        </span>
                        <p className="text-sm leading-7 sm:text-[15px]" style={{ color: theme.ink }}>
                          {achievement}
                        </p>
                      </div>
                    </CinematicReveal>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 8: CONTACT HUB */}
      {hasContact && (
        <section
          id="contact"
          className="relative py-24 sm:py-32"
          style={{ background: theme.sectionBand }}
        >
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <CinematicReveal>
              <div
                className="pb-glass relative overflow-hidden rounded-[2.5rem] p-9 text-center sm:p-14"
                style={{
                  background: `radial-gradient(ellipse at 50% 0%, ${theme.accentSoft}, transparent 60%), ${theme.surface}`
                }}
              >
                <p className="text-xs font-bold uppercase tracking-[0.24em]" style={{ color: theme.accentText }}>
                  Connect
                </p>
                <h2
                  className="mt-3 text-3xl font-extrabold tracking-[-0.03em] sm:text-5xl"
                  style={{ color: theme.ink }}
                >
                  Let&apos;s build something meaningful
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-base leading-7" style={{ color: theme.muted }}>
                  Reach out directly using the verified contact details and professional profiles below.
                </p>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  {portfolio.contactEmail && (
                    <a
                      href={`mailto:${portfolio.contactEmail}`}
                      className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition hover:-translate-y-0.5"
                      style={{
                        background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
                        color: '#ffffff'
                      }}
                    >
                      <FiMail /> {portfolio.contactEmail}
                    </a>
                  )}
                  {portfolio.phone && (
                    <a
                      href={`tel:${portfolio.phone.replace(/[^\d+]/g, '')}`}
                      className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition hover:-translate-y-0.5"
                      style={{ background: theme.surfaceSolid, color: theme.ink, border: `1px solid ${theme.border}` }}
                    >
                      <FiPhone style={{ color: theme.accent }} /> {portfolio.phone}
                    </a>
                  )}
                  {portfolio.location && (
                    <span
                      className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold"
                      style={{ background: theme.surfaceSolid, color: theme.muted, border: `1px solid ${theme.border}` }}
                    >
                      <FiMapPin style={{ color: theme.accent }} /> {portfolio.location}
                    </span>
                  )}
                </div>

                {socialLinks.length > 0 && (
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    {socialLinks.map((item) => {
                      const Icon = item.icon
                      return (
                        <a
                          key={item.label}
                          href={item.href}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition hover:-translate-y-0.5"
                          style={{
                            background: theme.accentSoft,
                            color: theme.accentText,
                            border: `1px solid ${theme.border}`
                          }}
                        >
                          <Icon /> {item.label}
                        </a>
                      )
                    })}
                  </div>
                )}

                {resumeDownloadUrl && (
                  <div className="mt-8">
                    <a
                      href={resumeDownloadUrl}
                      className="inline-flex items-center gap-2 text-sm font-bold underline underline-offset-4 transition hover:opacity-75"
                      style={{ color: theme.accentText }}
                    >
                      <FiDownload /> Download Resume ({portfolio.resumeFileName || 'PDF'})
                    </a>
                  </div>
                )}
              </div>
            </CinematicReveal>
          </div>
        </section>
      )}

      {/* Clean Minimal Footer */}
      <footer className="px-5 py-10 text-center text-xs" style={{ color: theme.muted, background: theme.bg, borderTop: `1px solid ${theme.border}` }}>
        <p>© {new Date().getFullYear()} {portfolio.name} · {portfolio.headline || theme.label}</p>
      </footer>
    </div>
    </PortfolioScrollAnimationsContext.Provider>
  )
}

export default GeneratedPortfolioView
