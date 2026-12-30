/* eslint-disable react/prop-types */
import { motion } from 'framer-motion'
import { useState } from 'react'

const particles = [
  { left: '18%', top: '24%', delay: '0s' },
  { left: '79%', top: '22%', delay: '1.1s' },
  { left: '24%', top: '72%', delay: '1.8s' },
  { left: '76%', top: '68%', delay: '0.6s' },
  { left: '51%', top: '17%', delay: '1.4s' }
]

function IntroSplash({ onSkip }) {
  const [leaving, setLeaving] = useState(false)

  return (
    <motion.div
      className="splash-screen"
      initial={{ opacity: 0 }}
      animate={{ opacity: leaving ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.55, ease: 'easeInOut' }}
      onAnimationComplete={() => {
        if (leaving) onSkip()
      }}
    >
      {particles.map((particle, index) => (
        <span
          key={index}
          className="splash-particle"
          style={{ left: particle.left, top: particle.top, animationDelay: particle.delay }}
        />
      ))}
      <div className="splash-content">
        <motion.div
          className="splash-monogram"
          initial={{ rotateY: -24, scale: 0.88, opacity: 0 }}
          animate={{ rotateY: 0, scale: 1, opacity: 1 }}
          transition={{ duration: 0.95, ease: [0.2, 0.8, 0.2, 1] }}
        >
          NT
        </motion.div>
        <div className="splash-name">NIKHIL TYAGI</div>
        <div className="splash-role">Software Engineer</div>
        <div className="splash-loader" aria-label="Loading portfolio" />
      </div>
      <button type="button" className="splash-skip" onClick={() => setLeaving(true)}>
        Skip intro
      </button>
    </motion.div>
  )
}

export default IntroSplash
