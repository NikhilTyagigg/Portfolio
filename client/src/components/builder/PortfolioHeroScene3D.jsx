/* eslint-disable react/no-unknown-property, react/prop-types */
import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Float, Html, Line, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import PortfolioSceneErrorBoundary from './PortfolioSceneErrorBoundary'

function AmbientParticles({ colors, count = 110 }) {
  const ref = useRef()
  const { positions, colorArray } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const cols = new Float32Array(count * 3)
    const palette = colors.map((c) => new THREE.Color(c))
    for (let i = 0; i < count; i += 1) {
      const r = 3.2 + ((i * 53) % 100) / 20
      const theta = i * 2.39996
      const y = (((i * 29) % 100) / 100 - 0.5) * 6.5
      pos[i * 3] = Math.cos(theta) * r
      pos[i * 3 + 1] = y
      pos[i * 3 + 2] = Math.sin(theta) * r - 1.5
      const c = palette[i % palette.length]
      cols[i * 3] = c.r
      cols[i * 3 + 1] = c.g
      cols[i * 3 + 2] = c.b
    }
    return { positions: pos, colorArray: cols }
  }, [colors, count])

  useFrame((state) => {
    if (!ref.current) return
    ref.current.rotation.y = state.clock.elapsedTime * 0.04
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={count} array={colorArray} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.055} vertexColors transparent opacity={0.62} sizeAttenuation />
    </points>
  )
}

function SoftwareScene({ theme }) {
  const nodes = useMemo(() => [
    [-1.9, 1.15, 0.2],
    [1.85, 1.0, -0.2],
    [1.7, -1.1, 0.45],
    [-1.65, -1.0, 0.3],
    [0, 1.85, -0.5]
  ], [])

  const links = useMemo(() => [
    [nodes[0], [0, 0, 0]],
    [nodes[1], [0, 0, 0]],
    [nodes[2], [0, 0, 0]],
    [nodes[3], [0, 0, 0]],
    [nodes[4], nodes[0]],
    [nodes[4], nodes[1]],
    [nodes[1], nodes[2]],
    [nodes[3], nodes[0]]
  ], [nodes])

  return (
    <group>
      <RoundedBox args={[1.65, 1.65, 1.65]} radius={0.18} smoothness={4}>
        <meshPhysicalMaterial
          color="#eaf2ff"
          roughness={0.08}
          metalness={0.08}
          transmission={0.78}
          thickness={0.7}
          clearcoat={1}
        />
      </RoundedBox>
      <mesh rotation={[0.4, 0.6, 0]}>
        <icosahedronGeometry args={[0.72, 0]} />
        <meshStandardMaterial color={theme.accent} metalness={0.55} roughness={0.22} />
      </mesh>
      <mesh rotation={[0.4, 0.6, 0]} scale={1.18}>
        <icosahedronGeometry args={[0.72, 0]} />
        <meshBasicMaterial color={theme.accent2} wireframe transparent opacity={0.42} />
      </mesh>
      {links.map(([start, end], i) => (
        <Line key={i} points={[start, end]} color={theme.accent2} transparent opacity={0.35} lineWidth={1.2} />
      ))}
      {nodes.map((pos, i) => (
        <mesh key={i} position={pos}>
          <octahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color={i % 2 === 0 ? theme.accent : theme.accent2} metalness={0.65} roughness={0.2} />
        </mesh>
      ))}
      <Html position={[-1.95, 1.15, 0.35]} center distanceFactor={9.5}>
        <div className="pb-code-slab px-3 py-2 font-mono text-[10px] leading-4 text-slate-700">
          <div style={{ color: theme.accent }}>{'const ship = () => {'}</div>
          <div className="pl-2 text-slate-500">{'return scale(vision)'}</div>
          <div style={{ color: theme.accent }}>{'}'}</div>
        </div>
      </Html>
      <Html position={[1.95, -0.95, 0.5]} center distanceFactor={9.5}>
        <div className="pb-code-slab px-3 py-2 font-mono text-[10px] text-slate-600">
          <span style={{ color: theme.accent2 }}>{'● '}</span>
          {'build: passing'}
        </div>
      </Html>
    </group>
  )
}

function DataScene({ theme }) {
  const barRefs = useRef([])
  const heights = useMemo(() => [0.7, 1.35, 1.05, 1.85, 1.45, 2.15, 1.65], [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    barRefs.current.forEach((mesh, idx) => {
      if (!mesh) return
      const wave = 1 + Math.sin(t * 1.4 + idx * 0.75) * 0.14
      mesh.scale.y = wave
    })
  })

  return (
    <group position={[0, -0.55, 0]}>
      {heights.map((h, idx) => (
        <mesh
          key={idx}
          ref={(el) => { barRefs.current[idx] = el }}
          position={[(idx - 3) * 0.52, h * 0.45, Math.sin(idx * 0.8) * 0.35]}
        >
          <boxGeometry args={[0.3, h, 0.3]} />
          <meshPhysicalMaterial
            color={idx % 2 === 0 ? theme.accent : theme.accent2}
            roughness={0.18}
            metalness={0.35}
            clearcoat={1}
          />
        </mesh>
      ))}
      <mesh rotation={[Math.PI / 2.1, 0, 0]} position={[0, 0.8, 0]}>
        <torusGeometry args={[2.15, 0.04, 16, 72]} />
        <meshStandardMaterial color={theme.accent} metalness={0.6} roughness={0.22} />
      </mesh>
      <mesh rotation={[Math.PI / 2.6, 0.5, 0]} position={[0, 1.15, 0]}>
        <torusGeometry args={[1.65, 0.025, 16, 64]} />
        <meshStandardMaterial color={theme.accent2} metalness={0.7} roughness={0.25} />
      </mesh>
    </group>
  )
}

function DesignerScene({ theme }) {
  return (
    <group>
      <mesh>
        <torusKnotGeometry args={[0.92, 0.25, 140, 26]} />
        <meshPhysicalMaterial
          color={theme.accent}
          roughness={0.12}
          metalness={0.12}
          clearcoat={1}
          transmission={0.42}
          thickness={1.1}
        />
      </mesh>
      <RoundedBox args={[2.4, 1.55, 0.08]} radius={0.12} position={[-1.05, 0.55, -0.95]} rotation={[0.1, 0.35, -0.08]}>
        <meshPhysicalMaterial color="#ffffff" roughness={0.15} clearcoat={1} transparent opacity={0.86} />
      </RoundedBox>
      <RoundedBox args={[1.8, 2.2, 0.08]} radius={0.12} position={[1.2, -0.35, -0.7]} rotation={[-0.08, -0.38, 0.08]}>
        <meshPhysicalMaterial color={theme.accent2} roughness={0.18} clearcoat={1} transparent opacity={0.26} />
      </RoundedBox>
      <mesh position={[-1.8, -1.1, 0.5]}>
        <sphereGeometry args={[0.32, 32, 32]} />
        <meshPhysicalMaterial color="#fb7185" roughness={0.1} clearcoat={1} />
      </mesh>
      <mesh position={[1.85, 1.15, 0.4]}>
        <sphereGeometry args={[0.24, 32, 32]} />
        <meshPhysicalMaterial color={theme.accent2} roughness={0.1} clearcoat={1} />
      </mesh>
    </group>
  )
}

function MechanicalScene({ theme }) {
  const ring1 = useRef()
  const ring2 = useRef()
  const ring3 = useRef()

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (ring1.current) ring1.current.rotation.z = t * 0.35
    if (ring2.current) ring2.current.rotation.x = -t * 0.45
    if (ring3.current) ring3.current.rotation.y = t * 0.55
  })

  return (
    <group>
      <group ref={ring1}>
        <mesh>
          <torusGeometry args={[1.75, 0.13, 20, 64]} />
          <meshStandardMaterial color={theme.accent2} metalness={0.88} roughness={0.2} />
        </mesh>
        {Array.from({ length: 12 }).map((_, i) => {
          const angle = (i / 12) * Math.PI * 2
          return (
            <mesh key={i} position={[Math.cos(angle) * 1.92, Math.sin(angle) * 1.92, 0]} rotation={[0, 0, angle]}>
              <boxGeometry args={[0.22, 0.14, 0.2]} />
              <meshStandardMaterial color={theme.accent2} metalness={0.9} roughness={0.24} />
            </mesh>
          )
        })}
      </group>
      <group ref={ring2}>
        <mesh>
          <torusGeometry args={[1.25, 0.09, 18, 48]} />
          <meshStandardMaterial color={theme.accent} metalness={0.82} roughness={0.22} />
        </mesh>
      </group>
      <group ref={ring3}>
        <mesh>
          <octahedronGeometry args={[0.68, 0]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.14} />
        </mesh>
        <mesh scale={1.35}>
          <icosahedronGeometry args={[0.55, 0]} />
          <meshBasicMaterial color={theme.accent} wireframe transparent opacity={0.4} />
        </mesh>
      </group>
    </group>
  )
}

function MarketingScene({ theme }) {
  return (
    <group>
      <RoundedBox args={[2.0, 1.35, 0.1]} radius={0.12} position={[-0.7, 0.6, -0.3]} rotation={[0.12, 0.3, -0.1]}>
        <meshPhysicalMaterial color={theme.accent} roughness={0.18} clearcoat={1} />
      </RoundedBox>
      <RoundedBox args={[1.9, 1.3, 0.1]} radius={0.12} position={[0.9, -0.45, 0.2]} rotation={[-0.1, -0.28, 0.12]}>
        <meshPhysicalMaterial color="#ffffff" roughness={0.15} clearcoat={1} />
      </RoundedBox>
      <mesh rotation={[0.6, 0.3, 0.4]}>
        <torusGeometry args={[1.85, 0.09, 20, 72]} />
        <meshPhysicalMaterial color={theme.accent2} roughness={0.18} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0.05, 0.5]}>
        <sphereGeometry args={[0.55, 36, 36]} />
        <meshPhysicalMaterial color="#fbbf24" roughness={0.14} metalness={0.2} clearcoat={1} />
      </mesh>
    </group>
  )
}

function FinanceScene({ theme }) {
  const pillars = [
    { x: -1.35, h: 1.0, z: -0.2 },
    { x: -0.68, h: 1.45, z: 0.2 },
    { x: 0, h: 2.05, z: 0.35 },
    { x: 0.68, h: 1.65, z: 0.15 },
    { x: 1.35, h: 2.35, z: -0.15 }
  ]

  return (
    <group position={[0, -0.75, 0]}>
      {pillars.map((p, idx) => (
        <RoundedBox key={idx} args={[0.42, p.h, 0.42]} radius={0.05} position={[p.x, p.h / 2, p.z]}>
          <meshPhysicalMaterial
            color={idx === 4 ? theme.accent2 : theme.accent}
            metalness={0.72}
            roughness={0.18}
            clearcoat={1}
          />
        </RoundedBox>
      ))}
      <mesh position={[0, 1.3, 0]} rotation={[Math.PI / 2.2, 0.25, 0]}>
        <torusGeometry args={[2.15, 0.032, 16, 72]} />
        <meshStandardMaterial color={theme.accent2} metalness={0.9} roughness={0.18} />
      </mesh>
      <mesh position={[0, 2.75, 0]}>
        <octahedronGeometry args={[0.38, 0]} />
        <meshPhysicalMaterial color={theme.accent2} metalness={0.85} roughness={0.14} />
      </mesh>
    </group>
  )
}

function StudentScene({ theme }) {
  return (
    <group>
      {[0, 1, 2, 3].map((step) => (
        <RoundedBox
          key={step}
          args={[0.8, 0.28, 0.8]}
          radius={0.07}
          position={[(step - 1.5) * 0.72, (step - 1.5) * 0.48, -step * 0.18]}
        >
          <meshPhysicalMaterial
            color={step % 2 === 0 ? theme.accent : theme.accent2}
            roughness={0.18}
            clearcoat={1}
          />
        </RoundedBox>
      ))}
      <mesh position={[0.4, 0.4, 0.3]}>
        <dodecahedronGeometry args={[0.68, 0]} />
        <meshPhysicalMaterial color="#ffffff" roughness={0.1} transmission={0.62} thickness={0.9} clearcoat={1} />
      </mesh>
      <mesh rotation={[Math.PI / 2.3, -0.3, 0]}>
        <torusGeometry args={[1.95, 0.032, 16, 64]} />
        <meshStandardMaterial color={theme.accent2} metalness={0.6} roughness={0.22} />
      </mesh>
    </group>
  )
}

function GeneralScene({ theme }) {
  return (
    <group>
      <RoundedBox args={[1.9, 1.9, 1.9]} radius={0.2} smoothness={5}>
        <meshPhysicalMaterial
          color="#edf4ff"
          roughness={0.08}
          transmission={0.82}
          thickness={0.75}
          clearcoat={1}
        />
      </RoundedBox>
      <mesh>
        <octahedronGeometry args={[0.85, 0]} />
        <meshStandardMaterial color={theme.accent} metalness={0.6} roughness={0.2} />
      </mesh>
      <mesh rotation={[Math.PI / 2.3, 0.2, 0]}>
        <torusGeometry args={[1.9, 0.038, 16, 64]} />
        <meshStandardMaterial color={theme.accent2} metalness={0.72} roughness={0.2} />
      </mesh>
    </group>
  )
}

function SkillOrbits({ skills }) {
  const displaySkills = (skills || []).slice(0, 6)
  const positions = [
    [-2.25, 1.2, 0.4],
    [2.2, 1.3, 0.1],
    [2.35, -0.05, 0.55],
    [1.85, -1.45, 0.25],
    [-2.05, -1.3, 0.2],
    [-2.35, 0.0, 0.5]
  ]

  return displaySkills.map((skill, idx) => (
    <Float key={`${skill}-${idx}`} speed={0.85 + idx * 0.08} rotationIntensity={0.06} floatIntensity={0.22}>
      <Html position={positions[idx]} center distanceFactor={9.2}>
        <span className="pb-skill-chip">{skill}</span>
      </Html>
    </Float>
  ))
}

function SceneRig({ theme, skills, pointerRef, scrollProgressRef }) {
  const rigRef = useRef()

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    const progress = scrollProgressRef?.current || 0
    const px = pointerRef?.current?.x || 0
    const py = pointerRef?.current?.y || 0

    if (rigRef.current) {
      const targetRotY = t * 0.14 + px * 0.32 + progress * 1.15
      const targetRotX = py * -0.22 + progress * 0.25
      rigRef.current.rotation.y = THREE.MathUtils.lerp(rigRef.current.rotation.y, targetRotY, dt * 3)
      rigRef.current.rotation.x = THREE.MathUtils.lerp(rigRef.current.rotation.x, targetRotX, dt * 3)
      const targetY = Math.sin(t * 0.7) * 0.12 - progress * 0.65
      rigRef.current.position.y = THREE.MathUtils.lerp(rigRef.current.position.y, targetY, dt * 3)
    }

    // Scroll-linked cinematic camera movement
    const targetCamZ = 7.4 - Math.min(progress, 1) * 2.1
    const targetCamX = px * 0.45 + Math.sin(progress * Math.PI) * 0.85
    const targetCamY = py * 0.3 - progress * 0.4
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetCamZ, dt * 3.5)
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, targetCamX, dt * 3.5)
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, targetCamY, dt * 3.5)
    state.camera.lookAt(0, 0, 0)
  })

  const renderProfessionScene = () => {
    switch (theme.sceneMode) {
      case 'software_engineer': return <SoftwareScene theme={theme} />
      case 'data_analyst': return <DataScene theme={theme} />
      case 'ui_ux_designer': return <DesignerScene theme={theme} />
      case 'mechanical_engineer': return <MechanicalScene theme={theme} />
      case 'marketing_professional': return <MarketingScene theme={theme} />
      case 'finance_professional': return <FinanceScene theme={theme} />
      case 'student_fresher': return <StudentScene theme={theme} />
      default: return <GeneralScene theme={theme} />
    }
  }

  return (
    <>
      <ambientLight intensity={1.45} />
      <directionalLight position={[5, 6, 5]} intensity={2.6} color="#ffffff" />
      <pointLight position={[-4, 2, 3]} intensity={18} color={theme.accent} />
      <pointLight position={[4, -2, -1]} intensity={14} color={theme.accent2} />
      <Environment preset="studio" />
      <AmbientParticles colors={theme.particleColors} />
      <Float speed={1.05} rotationIntensity={0.08} floatIntensity={0.18}>
        <group ref={rigRef}>
          {renderProfessionScene()}
        </group>
      </Float>
      <SkillOrbits skills={skills} />
      <ContactShadows position={[0, -2.35, 0]} opacity={0.16} scale={6.5} blur={2.6} far={4} resolution={256} />
    </>
  )
}

function HeroFallback({ theme }) {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div
        className="pb-float-slow flex h-44 w-44 items-center justify-center rounded-[2.5rem] border border-white/90"
        style={{
          background: `linear-gradient(145deg, #ffffff 0%, ${theme.bgAlt} 100%)`,
          boxShadow: `0 24px 60px ${theme.accentSoft}`
        }}
      >
        <div
          className="h-20 w-20 rotate-12 rounded-2xl"
          style={{ background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})` }}
        />
      </div>
    </div>
  )
}

function PortfolioHeroScene3D({ theme, skills, pointerRef, scrollProgressRef }) {
  return (
    <PortfolioSceneErrorBoundary fallback={<HeroFallback theme={theme} />}>
      <Canvas
        camera={{ position: [0, 0, 7.4], fov: 37 }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        fallback={<HeroFallback theme={theme} />}
      >
        <SceneRig
          theme={theme}
          skills={skills}
          pointerRef={pointerRef}
          scrollProgressRef={scrollProgressRef}
        />
      </Canvas>
    </PortfolioSceneErrorBoundary>
  )
}

export default PortfolioHeroScene3D
