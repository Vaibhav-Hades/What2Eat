'use client'

import { useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { useRouter } from 'next/navigation'
import * as THREE from 'three'

function ChefFace({ hovered, clicked }: { hovered: boolean; clicked: boolean }) {
  const groupRef  = useRef<THREE.Group>(null)
  const eyeL      = useRef<THREE.Mesh>(null)
  const eyeR      = useRef<THREE.Mesh>(null)
  const clock     = useRef(0)

  useFrame((_, delta) => {
    clock.current += delta
    if (!groupRef.current) return

    const t = clock.current

    // float up/down
    groupRef.current.position.y = Math.sin(t * 1.1) * 0.07

    // idle tilt oscillation (x + z)
    groupRef.current.rotation.x = Math.sin(t * 0.7) * 0.12
    groupRef.current.rotation.z = Math.sin(t * 0.5) * 0.08

    // "looking around" — slow Y sway
    groupRef.current.rotation.y = Math.sin(t * 0.4) * 0.35

    // click bounce: scale down then spring back
    const targetScale = clicked ? 0.88 : hovered ? 1.12 : 1.0
    groupRef.current.scale.lerp(
      new THREE.Vector3(targetScale, targetScale, targetScale),
      clicked ? 0.35 : 0.1
    )

    // eyes blink: squish Y every ~3s
    const blinkCycle = t % 3
    const blinkScale = blinkCycle > 2.85 ? Math.max(0.1, 1 - (blinkCycle - 2.85) * 20) : 1
    if (eyeL.current) eyeL.current.scale.y = blinkScale
    if (eyeR.current) eyeR.current.scale.y = blinkScale
  })

  const headMat   = <meshStandardMaterial color="#f5c842" roughness={0.4} metalness={0.1} />
  const darkMat   = <meshStandardMaterial color="#1a1a1a" roughness={0.6} metalness={0.0} />
  const whiteMat  = <meshStandardMaterial color="#ffffff" roughness={0.5} metalness={0.0} />
  const cheekMat  = <meshStandardMaterial color="#e8a030" roughness={0.5} metalness={0.0} transparent opacity={0.5} />

  return (
    <group ref={groupRef}>

      {/* ── Head ── */}
      <mesh>
        <sphereGeometry args={[0.52, 32, 32]} />
        {headMat}
      </mesh>

      {/* ── Chef toque (hat brim) ── */}
      <mesh position={[0, 0.46, 0]}>
        <cylinderGeometry args={[0.54, 0.54, 0.08, 32]} />
        {whiteMat}
      </mesh>
      {/* hat body */}
      <mesh position={[0, 0.76, 0]}>
        <cylinderGeometry args={[0.38, 0.50, 0.56, 32]} />
        {whiteMat}
      </mesh>
      {/* hat top dome */}
      <mesh position={[0, 1.04, 0]}>
        <sphereGeometry args={[0.38, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        {whiteMat}
      </mesh>

      {/* ── Eyes ── */}
      <mesh ref={eyeL} position={[-0.18, 0.1, 0.46]}>
        <sphereGeometry args={[0.085, 16, 16]} />
        {darkMat}
      </mesh>
      <mesh ref={eyeR} position={[0.18, 0.1, 0.46]}>
        <sphereGeometry args={[0.085, 16, 16]} />
        {darkMat}
      </mesh>

      {/* eye shine */}
      <mesh position={[-0.155, 0.13, 0.535]}>
        <sphereGeometry args={[0.025, 8, 8]} />
        {whiteMat}
      </mesh>
      <mesh position={[0.205, 0.13, 0.535]}>
        <sphereGeometry args={[0.025, 8, 8]} />
        {whiteMat}
      </mesh>

      {/* ── Smile ── */}
      {[-0.12, -0.06, 0, 0.06, 0.12].map((x, i) => (
        <mesh key={i} position={[x, -0.14 + Math.abs(x) * 0.6, 0.49]}>
          <sphereGeometry args={[0.038, 8, 8]} />
          {darkMat}
        </mesh>
      ))}

      {/* ── Cheeks ── */}
      <mesh position={[-0.32, -0.04, 0.36]}>
        <sphereGeometry args={[0.11, 16, 16]} />
        {cheekMat}
      </mesh>
      <mesh position={[0.32, -0.04, 0.36]}>
        <sphereGeometry args={[0.11, 16, 16]} />
        {cheekMat}
      </mesh>

    </group>
  )
}

export default function ThreeChef() {
  const router  = useRouter()
  const [hovered, setHovered] = useState(false)
  const [clicked, setClicked] = useState(false)

  const handleClick = () => {
    setClicked(true)
    setTimeout(() => {
      setClicked(false)
      router.push('/chat')
    }, 180)
  }

  return (
    <div
      onClick={handleClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      title="Ask Chef 🤖"
      style={{
        position: 'fixed',
        bottom: '90px',
        right: '20px',
        width: '80px',
        height: '80px',
        borderRadius: '50%',
        background: '#ffcf12',
        zIndex: 999,
        cursor: 'pointer',
        overflow: 'hidden',
        boxShadow: hovered
          ? '0 0 0 4px rgba(255,207,18,0.35), 0 8px 32px rgba(255,207,18,0.6)'
          : '0 0 0 2px rgba(255,207,18,0.15), 0 4px 20px rgba(255,207,18,0.35)',
        transition: 'box-shadow 0.25s ease',
      }}
    >
      <Canvas
        camera={{ position: [0, 0.18, 2.6], fov: 46 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.9} />
        <directionalLight position={[3, 5, 3]} intensity={1.1} />
        <pointLight position={[-2, -1, 2]} intensity={0.4} color="#ffe066" />
        <ChefFace hovered={hovered} clicked={clicked} />
      </Canvas>
    </div>
  )
}
