/* eslint-disable react/no-unknown-property, react/prop-types */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Float } from '@react-three/drei'
import { motion } from 'framer-motion'
import * as THREE from 'three'
import { getInitials } from '../../lib/portfolioThemes'
import PortfolioSceneErrorBoundary from './PortfolioSceneErrorBoundary'

function SplashParticles({ colors }) {
  const meshRef = useRef()
  const count = 90

  const { positions, colorArray } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const cols = new Float32Array(count * 3)
    const palette = colors.map((hex) => new THREE.Color(hex))
    for (let i = 0; i < count; i += 1) {
      const radius = 2.6 + ((i * 37) % 100) / 28
      const angle = i * 2.39996
      const y = (((i * 19) % 100) / 100 - 0.5) * 4.5
      pos[i * 3] = Math.cos(angle) * radius
      pos[i * 3 + 1] = y
      pos[i * 3 + 2] = Math.sin(angle) * radius - 0.8
      const color = palette[i % palette.length]
      cols[i * 3] = color.r
      cols[i * 3 + 1] = color.g
      cols[i * 3 + 2] = color.b
    }
    return { positions: pos, colorArray: cols }
  }, [colors])

  useFrame((state) => {
    if (!meshRef.current) return
    meshRef.current.rotation.y = state.clock.elapsedTime * 0.14
    meshRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.08
  })

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={count} array={colorArray} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.075} vertexColors transparent opacity={0.78} sizeAttenuation />
    </points>
  )
}

function SplashSymbol({ mode, accent, accent2, zooming }) {
  const groupRef = useRef()

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    if (groupRef.current) {
      groupRef.current.rotation.y = t * 0.65
      groupRef.current.rotation.x = Math.sin(t * 0.45) * 0.18
      const targetScale = zooming ? 2.4 : 1
      groupRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), Math.min(delta * 4.5, 1))
    }
    const targetZ = zooming ? 2.1 : Math.max(5.1, 7.6 - t * 1.1)
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetZ, Math.min(delta * 3.5, 1))
    state.camera.lookAt(0, 0, 0)
  })

  return (
    <Float speed={1.6} rotationIntensity={0.22} floatIntensity={0.25}>
      <group ref={groupRef}>
        {mode === 'mechanical_engineer' && (
          <>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[1.4, 0.12, 20, 48]} />
              <meshStandardMaterial color={accent2} metalness={0.85} roughness={0.2} />
            </mesh>
            <mesh rotation={[0.45, 0.3, 0]}>
              <torusGeometry args={[1.05, 0.08, 16, 40]} />
              <meshStandardMaterial color={accent} metalness={0.8} roughness={0.25} />
            </mesh>
            <mesh>
              <octahedronGeometry args={[0.62, 0]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.18} />
            </mesh>
          </>
        )}
        {mode === 'data_analyst' && (
          <>
            {[-0.75, -0.25, 0.25, 0.75].map((x, idx) => (
              <mesh key={x} position={[x, -0.3 + idx * 0.18, 0]}>
                <boxGeometry args={[0.3, 0.55 + idx * 0.38, 0.3]} />
                <meshPhysicalMaterial
                  color={idx % 2 === 0 ? accent : accent2}
                  roughness={0.18}
                  metalness={0.35}
                  clearcoat={1}
                />
              </mesh>
            ))}
            <mesh rotation={[Math.PI / 2.2, 0, 0]}>
              <torusGeometry args={[1.55, 0.04, 16, 64]} />
              <meshStandardMaterial color={accent} metalness={0.6} roughness={0.2} />
            </mesh>
          </>
        )}
        {mode === 'ui_ux_designer' && (
          <>
            <mesh>
              <torusKnotGeometry args={[0.85, 0.24, 128, 24]} />
              <meshPhysicalMaterial
                color={accent}
                roughness={0.15}
                metalness={0.2}
                clearcoat={1}
                transmission={0.35}
                thickness={0.8}
              />
            </mesh>
            <mesh rotation={[0.3, -0.3, 0.2]} position={[0, 0, -0.7]}>
              <boxGeometry args={[2.2, 1.5, 0.08]} />
              <meshStandardMaterial color={accent2} transparent opacity={0.24} />
            </mesh>
          </>
        )}
        {mode === 'finance_professional' && (
          <>
            <mesh rotation={[0, Math.PI / 4, 0]}>
              <octahedronGeometry args={[1.15, 0]} />
              <meshPhysicalMaterial color={accent} metalness={0.78} roughness={0.16} clearcoat={1} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0.2, 0]}>
              <torusGeometry args={[1.65, 0.035, 16, 64]} />
              <meshStandardMaterial color={accent2} metalness={0.9} roughness={0.18} />
            </mesh>
          </>
        )}
        {(mode === 'software_engineer' || mode === 'marketing_professional' || mode === 'student_fresher' || mode === 'general') && (
          <>
            <mesh>
              <icosahedronGeometry args={[1.08, 0]} />
              <meshPhysicalMaterial
                color={accent}
                metalness={0.35}
                roughness={0.15}
                clearcoat={1}
                transparent
                opacity={0.9}
              />
            </mesh>
            <mesh scale={1.32}>
              <icosahedronGeometry args={[1.08, 0]} />
              <meshBasicMaterial color={accent2} wireframe transparent opacity={0.35} />
            </mesh>
            <mesh rotation={[Math.PI / 2.4, 0.35, 0]}>
              <torusGeometry args={[1.72, 0.035, 16, 64]} />
              <meshStandardMaterial color={accent2} metalness={0.72} roughness={0.2} />
            </mesh>
          </>
        )}
      </group>
    </Float>
  )
}

function PortfolioSplash3D({ name, designation, theme, onComplete }) {
  const [zooming, setZooming] = useState(false)
  const initials = getInitials(name)
  const finishedRef = useRef(false)

  const triggerExit = () => {
    if (finishedRef.current) return
    finishedRef.current = true
    setZooming(true)
    window.setTimeout(() => onComplete?.(), 580)
  }

  useEffect(() => {
    const timer = window.setTimeout(triggerExit, 2450)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <motion.div
      className="pb-splash-overlay flex items-center justify-center"
      style={{ background: theme.splashBg }}
      initial={{ opacity: 1 }}
      animate={zooming ? { opacity: 0, scale: 1.18 } : { opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      role="dialog"
      aria-label={`Loading ${name} portfolio`}
    >
      {/* Subtle 3D Canvas Layer */}
      <div className="absolute inset-0 opacity-90" aria-hidden="true">
        <PortfolioSceneErrorBoundary fallback={null}>
          <Canvas
            camera={{ position: [0, 0, 7.2], fov: 38 }}
            dpr={[1, 1.5]}
            gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
          >
            <ambientLight intensity={1.35} />
            <directionalLight position={[4, 5, 5]} intensity={2.4} color="#ffffff" />
            <pointLight position={[-4, 2, 3]} intensity={16} color={theme.accent} />
            <pointLight position={[3, -2, 2]} intensity={12} color={theme.accent2} />
            <Environment preset="studio" />
            <SplashParticles colors={theme.particleColors} />
            <SplashSymbol
              mode={theme.sceneMode}
              accent={theme.accent}
              accent2={theme.accent2}
              zooming={zooming}
            />
          </Canvas>
        </PortfolioSceneErrorBoundary>
      </div>

      {/* Radial Vignette for Crisp Typography */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.12) 48%, transparent 78%)'
        }}
      />

      {/* Monogram + Name + Designation Reveal */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <motion.div
          className="relative flex h-28 w-28 items-center justify-center rounded-[2rem] border border-white/90 sm:h-32 sm:w-32"
          style={{
            background: `linear-gradient(145deg, #ffffff 10%, ${theme.bgAlt} 100%)`,
            boxShadow: `inset 0 2px 3px #fff, 0 24px 65px ${theme.accentSoft}, 0 8px 24px rgba(15,23,42,0.1)`
          }}
          initial={{ scale: 0.72, opacity: 0, rotateY: -28 }}
          animate={zooming ? { scale: 1.5, opacity: 0 } : { scale: 1, opacity: 1, rotateY: 0 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        >
          <span
            className="text-4xl font-black tracking-[-0.08em] sm:text-5xl"
            style={{
              backgroundImage: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            {initials}
          </span>
          <span
            className="pb-pulse-ring pointer-events-none absolute -inset-3 rounded-[2.4rem] border"
            style={{ borderColor: theme.accentSoft }}
          />
        </motion.div>

        <motion.h1
          className="mt-7 text-3xl font-extrabold uppercase tracking-[0.2em] sm:text-4xl"
          style={{ color: theme.ink }}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          {name}
        </motion.h1>

        {designation && (
          <motion.p
            className="mt-2.5 text-sm font-semibold uppercase tracking-[0.24em]"
            style={{ color: theme.accentText }}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            {designation}
          </motion.p>
        )}

        <motion.div
          className="mt-7 h-[3px] w-32 overflow-hidden rounded-full"
          style={{ background: theme.accentSoft }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.45 }}
        >
          <motion.div
            className="h-full rounded-full"
            style={{ background: `linear-gradient(90deg, ${theme.accent}, ${theme.accent2})` }}
            initial={{ x: '-100%' }}
            animate={{ x: '0%' }}
            transition={{ duration: 2.1, ease: [0.4, 0, 0.2, 1] }}
          />
        </motion.div>
      </div>

      <button
        type="button"
        onClick={triggerExit}
        className="absolute bottom-7 right-7 z-20 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] transition hover:opacity-80"
        style={{
          color: theme.muted,
          background: 'rgba(255,255,255,0.75)',
          border: `1px solid ${theme.border}`
        }}
      >
        Skip intro
      </button>
    </motion.div>
  )
}

export default PortfolioSplash3D
