/* eslint-disable react/no-unknown-property, react/prop-types */
import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Float, Html, MeshTransmissionMaterial, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'

const technologies = [
  { label: 'Java', position: [-1.7, 1.1, 0.35] },
  { label: 'Spring Boot', position: [1.65, 1.5, 0.15] },
  { label: 'React', position: [1.75, 0.15, 0.5] },
  { label: 'Docker', position: [1.65, -1.3, 0.2] },
  { label: 'Kubernetes', position: [-1.6, -1.35, 0.1] },
  { label: 'Google Cloud', position: [-1.7, 0.1, 0.55] },
  { label: 'BigQuery', position: [-0.75, 1.9, 0] },
  { label: 'PostgreSQL', position: [0.75, -1.9, 0.3] }
]

function Monogram() {
  const silver = '#aeb9c8'
  const bar = (position, size, rotation = 0) => (
    <RoundedBox position={position} args={size} radius={0.035} smoothness={3} rotation={[0, 0, rotation]}>
      <meshStandardMaterial color={silver} metalness={0.78} roughness={0.28} />
    </RoundedBox>
  )

  return (
    <group position={[0, 0, 0.05]}>
      {bar([-0.56, 0, 0], [0.15, 1.34, 0.18])}
      {bar([-0.13, 0, 0], [0.15, 1.34, 0.18])}
      {bar([-0.35, 0, 0.04], [0.15, 1.42, 0.18], -0.57)}
      {bar([0.5, 0, 0], [0.16, 1.25, 0.18])}
      {bar([0.5, 0.57, 0], [0.78, 0.16, 0.18])}
    </group>
  )
}

function Crystal({ isOrbiting, pointerX, pointerY }) {
  const group = useRef()

  useFrame((state, delta) => {
    if (!group.current) return
    const targetX = pointerY.get() * -0.16
    const targetY = pointerX.get() * 0.2
    group.current.rotation.x += (targetX - group.current.rotation.x) * Math.min(delta * 2.2, 1)
    group.current.rotation.y += ((isOrbiting ? state.clock.elapsedTime * 0.12 : 0) + targetY - group.current.rotation.y) * Math.min(delta * 2, 1)
  })

  return (
    <group ref={group}>
      <RoundedBox args={[2.15, 2.15, 2.15]} radius={0.1} smoothness={5}>
        <MeshTransmissionMaterial
          color="#eaf3ff"
          thickness={0.65}
          roughness={0.08}
          transmission={0.96}
          ior={1.16}
          chromaticAberration={0.025}
          anisotropy={0.08}
          clearcoat={1}
          clearcoatRoughness={0.06}
          attenuationColor="#dbeafe"
          attenuationDistance={4}
          samples={4}
          resolution={256}
        />
      </RoundedBox>
      <Monogram />
      <mesh position={[0, 0, 0.02]}>
        <boxGeometry args={[2.2, 2.2, 2.2]} />
        <meshBasicMaterial color="#dbeafe" wireframe transparent opacity={0.075} />
      </mesh>
    </group>
  )
}

function TechnologyBadges({ isOrbiting }) {
  return technologies.map((technology, index) => (
    <Float key={technology.label} speed={isOrbiting ? 0.7 + index * 0.06 : 0} rotationIntensity={0.12} floatIntensity={0.16}>
      <Html position={technology.position} center distanceFactor={9} transform sprite>
        <span className="scene-tech-label">{technology.label}</span>
      </Html>
    </Float>
  ))
}

function SceneFallback() {
  return <div className="scene-canvas-fallback" aria-hidden="true"><div className="scene-fallback-monogram">NT</div></div>
}

function HeroScene({ isOrbiting, pointerX, pointerY }) {
  return (
    <Canvas
      camera={{ position: [0, 0, 7.4], fov: 36 }}
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
      fallback={<SceneFallback />}
      onCreated={({ gl }) => {
        gl.setClearColor(new THREE.Color('#f8fafc'), 0)
        gl.outputColorSpace = THREE.SRGBColorSpace
      }}
    >
      <ambientLight intensity={1.5} />
      <directionalLight position={[4, 5, 5]} intensity={3.5} color="#ffffff" />
      <pointLight position={[-4, 2, 3]} intensity={28} color="#93c5fd" />
      <pointLight position={[3, -3, -1]} intensity={18} color="#c4b5fd" />
      <Environment preset="studio" />
      <Float speed={isOrbiting ? 1.1 : 0} rotationIntensity={0.07} floatIntensity={0.18}>
        <Crystal isOrbiting={isOrbiting} pointerX={pointerX} pointerY={pointerY} />
      </Float>
      <TechnologyBadges isOrbiting={isOrbiting} />
      <ContactShadows position={[0, -2.05, 0]} opacity={0.18} scale={5} blur={2.6} far={3.3} resolution={256} />
    </Canvas>
  )
}

export default HeroScene
