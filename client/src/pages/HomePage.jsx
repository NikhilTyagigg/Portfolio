import { lazy, Suspense, useState } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { FiArrowRight, FiDownload, FiGithub, FiLinkedin, FiMail } from 'react-icons/fi'
import { Link } from 'react-router-dom'

const HeroScene = lazy(() => import('../components/HeroScene'))

const stats = [
  { label: 'Projects Completed', value: '18+', suffix: '' },
  { label: 'Years of Experience', value: '2', suffix: '+' },
  { label: 'GitHub Contributions', value: '7.5K', suffix: '' },
  { label: 'Technologies Used', value: '12', suffix: '' }
]

const roles = ['Backend Developer', 'Software Engineer', 'Java Developer', 'Cloud Engineer']

function SceneFallback() {
  return (
    <div className="scene-canvas-fallback" aria-hidden="true">
      <div className="scene-fallback-monogram">NT</div>
    </div>
  )
}

function HomePage() {
  const [activeLayer, setActiveLayer] = useState(true)
  const prefersReducedMotion = useReducedMotion()
  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [5, -5]), { stiffness: 140, damping: 22 })
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-6, 6]), { stiffness: 140, damping: 22 })

  const handleSceneMove = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect()
    pointerX.set((event.clientX - bounds.left) / bounds.width - 0.5)
    pointerY.set((event.clientY - bounds.top) / bounds.height - 0.5)
  }

  const resetScene = () => {
    pointerX.set(0)
    pointerY.set(0)
  }

  return (
    <div className="space-y-20 pb-16">
      <section className="hero-grid grid items-center gap-8 py-8 md:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:py-12">
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <div className="hero-kicker mb-7 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.12)]" />
            Available for opportunities
          </div>

          <h1 className="hero-heading font-extrabold text-slate-950">
            Nikhil<br />Tyagi<span className="text-blue-600">.</span>
          </h1>

          <div className="mt-5 flex min-h-[2.4rem] items-center gap-2 text-lg text-slate-600 sm:text-xl">
            <span className="font-medium">I am a</span>
            <span className="font-semibold text-blue-700">{roles[0]}</span>
          </div>

          <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">
            Software engineer focused on building scalable backend systems, cloud-native products, and data-driven experiences using Java, Spring Boot, React, and modern DevOps tooling.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <a href="/resume" className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-3 font-semibold text-white shadow-[0_12px_25px_rgba(37,99,235,0.2)] transition hover:-translate-y-0.5 hover:bg-blue-700">
              <FiDownload /> Download Resume
            </a>
            <Link to="/contact" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3 font-semibold text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:text-blue-700">
              Contact Me <FiArrowRight />
            </Link>
            <Link to="/projects" className="inline-flex items-center gap-2 rounded-full px-4 py-3 font-semibold text-slate-600 transition hover:text-blue-700">
              View Projects
            </Link>
          </div>

          <div className="mt-8 flex gap-5 text-xl text-slate-500">
            <a href="https://github.com/NikhilTyagigg" target="_blank" rel="noreferrer" aria-label="GitHub" className="transition hover:-translate-y-0.5 hover:text-blue-700"><FiGithub /></a>
            <a href="https://www.linkedin.com/in/nikhil-tyagi-6040b6216/" target="_blank" rel="noreferrer" aria-label="LinkedIn" className="transition hover:-translate-y-0.5 hover:text-blue-700"><FiLinkedin /></a>
            <a href="mailto:placeholder@email.com" aria-label="Email" className="transition hover:-translate-y-0.5 hover:text-blue-700"><FiMail /></a>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97, x: 16 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          transition={{ duration: 0.75, delay: 0.12, ease: [0.2, 0.8, 0.2, 1] }}
          className="hero-scene-wrap"
          onMouseMove={handleSceneMove}
          onMouseLeave={resetScene}
          style={{ rotateX, rotateY, transformPerspective: 1100 }}
        >
          <div className="hero-scene">
            <Suspense fallback={<SceneFallback />}>
              <HeroScene isOrbiting={activeLayer && !prefersReducedMotion} pointerX={pointerX} pointerY={pointerY} />
            </Suspense>
          </div>
          <div className="mt-4 flex items-center justify-between px-2 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-slate-400">
            <span>Move to explore · Interactive 3D</span>
            <button type="button" onClick={() => setActiveLayer((current) => !current)} className="text-blue-700 transition hover:text-blue-900">
              {activeLayer ? 'Pause orbit' : 'Resume orbit'}
            </button>
          </div>
        </motion.div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + index * 0.08, duration: 0.5 }}
            className="stat-card soft-card rounded-2xl p-5"
          >
            <div className="text-3xl font-extrabold tracking-tight text-slate-900">{stat.value}<span className="text-blue-600">{stat.suffix}</span></div>
            <div className="mt-2 text-sm text-slate-500">{stat.label}</div>
          </motion.div>
        ))}
      </section>
    </div>
  )
}

export default HomePage
