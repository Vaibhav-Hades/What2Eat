'use client'

import { useRef, useState, Suspense, useEffect, useCallback } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { useRouter } from 'next/navigation'
import * as THREE from 'three'

// shared mouse position in normalised [-1, 1] — updated outside React render cycle
const mouse = { x: 0, y: 0 }

function Model({
  hovered,
  clickedRef,
}: {
  hovered: boolean
  clickedRef: React.MutableRefObject<boolean>
}) {
  const { scene } = useGLTF('/models/chef.glb')
  const ref   = useRef<THREE.Group>(null)
  const clock = useRef(0)

  useFrame((_, delta) => {
    clock.current += delta
    if (!ref.current) return
    const t = clock.current

    // ── idle float ──
    ref.current.position.y = -1 + Math.sin(t * 1.2) * 0.07

    // ── idle tilt (x oscillation) ──
    const targetX = Math.sin(t * 0.6) * 0.08
    ref.current.rotation.x += (targetX - ref.current.rotation.x) * 0.05

    // ── slow base Y rotation + cursor follow ──
    const baseY   = ref.current.rotation.y + delta * 0.5
    const cursorY = mouse.x * 0.25          // clamp via small multiplier
    ref.current.rotation.y += (baseY + cursorY - ref.current.rotation.y) * 0.04

    // ── cursor follow on X (look up/down slightly) ──
    const cursorX = -mouse.y * 0.15
    ref.current.rotation.x += (cursorX - ref.current.rotation.x) * 0.04

    // ── scale: click bounce → hover → idle ──
    const targetScale = clickedRef.current ? 0.92 : hovered ? 1.05 : 1.0
    const lerpSpeed   = clickedRef.current ? 0.3 : 0.08
    ref.current.scale.lerp(
      new THREE.Vector3(targetScale, targetScale, targetScale),
      lerpSpeed
    )
  })

  return <primitive ref={ref} object={scene} scale={2} position={[0, -1, 0]} />
}

function FallbackSphere({
  hovered,
  clickedRef,
}: {
  hovered: boolean
  clickedRef: React.MutableRefObject<boolean>
}) {
  const ref   = useRef<THREE.Mesh>(null)
  const clock = useRef(0)

  useFrame((_, delta) => {
    clock.current += delta
    if (!ref.current) return
    ref.current.rotation.y += delta * 0.7
    ref.current.position.y  = Math.sin(clock.current * 1.2) * 0.07
    const targetScale = clickedRef.current ? 0.92 : hovered ? 1.05 : 1.0
    ref.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1)
  })

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.6, 32, 32]} />
      <meshStandardMaterial color="#000000" metalness={0.6} roughness={0.2} />
    </mesh>
  )
}

function SceneContent({
  hovered,
  clickedRef,
}: {
  hovered: boolean
  clickedRef: React.MutableRefObject<boolean>
}) {
  const [failed, setFailed] = useState(false)
  if (failed) return <FallbackSphere hovered={hovered} clickedRef={clickedRef} />
  return (
    <Suspense fallback={<FallbackSphere hovered={hovered} clickedRef={clickedRef} />}>
      <ModelWithCatch
        hovered={hovered}
        clickedRef={clickedRef}
        onError={() => setFailed(true)}
      />
    </Suspense>
  )
}

function ModelWithCatch({
  hovered,
  clickedRef,
  onError,
}: {
  hovered: boolean
  clickedRef: React.MutableRefObject<boolean>
  onError: () => void
}) {
  try {
    return <Model hovered={hovered} clickedRef={clickedRef} />
  } catch {
    onError()
    return <FallbackSphere hovered={hovered} clickedRef={clickedRef} />
  }
}

export default function ChefModel() {
  const router     = useRouter()
  const [hovered, setHovered] = useState(false)
  const clickedRef = useRef(false)   // ref avoids re-render on every click frame
  const containerRef = useRef<HTMLDivElement>(null)

  // track mouse relative to viewport centre, normalised to [-1, 1]
  const onMouseMove = useCallback((e: MouseEvent) => {
    mouse.x =  (e.clientX / window.innerWidth  - 0.5) * 2
    mouse.y = -(e.clientY / window.innerHeight - 0.5) * 2
  }, [])

  useEffect(() => {
    window.addEventListener('mousemove', onMouseMove, { passive: true })
    return () => window.removeEventListener('mousemove', onMouseMove)
  }, [onMouseMove])

  const handleClick = () => {
    clickedRef.current = true
    setTimeout(() => {
      clickedRef.current = false
      router.push('/chat')
    }, 180)
  }

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); mouse.x = 0; mouse.y = 0 }}
      title="Ask Chef 🤖"
      style={{
        position: 'fixed',
        bottom: '100px',
        right: '20px',
        width: '90px',
        height: '90px',
        borderRadius: '50%',
        background: '#ffcf12',
        overflow: 'hidden',
        cursor: 'pointer',
        zIndex: 999,
        boxShadow: hovered
          ? '0 0 0 4px rgba(255,207,18,0.4), 0 8px 36px rgba(255,207,18,0.7)'
          : '0 0 0 2px rgba(255,207,18,0.15), 0 4px 20px rgba(255,207,18,0.4)',
        transition: 'box-shadow 0.25s ease',
      }}
    >
      <Canvas
        camera={{ position: [0, 0.5, 3.5], fov: 45 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.8} />
        <directionalLight position={[2, 2, 2]} intensity={1.2} />
        <pointLight position={[-2, 1, 2]} intensity={0.4} color="#ffe066" />
        <SceneContent hovered={hovered} clickedRef={clickedRef} />
      </Canvas>
    </div>
  )
}

useGLTF.preload('/models/chef.glb')
