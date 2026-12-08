import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, ContactShadows, Environment, Lightformer, RoundedBox, Bvh } from '@react-three/drei'
import * as THREE from 'three'
import {
  buildCarGeometry, makeCarMaterial, describePoint, WHEELS, MIRRORS, PAINT,
  AXLE_Y,
} from './carModel'
import { ORBIT_TARGET, VIEW_PRESETS } from './views'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const TARGET = new THREE.Vector3(...ORBIT_TARGET)
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t))

// ── The car. Every mesh carries userData.part so a click can be named.
const Car = ({ carRef }) => {
  const g = useMemo(() => buildCarGeometry(), [])
  const bodyMat = useMemo(() => makeCarMaterial(0), [])
  const cabinMat = useMemo(() => makeCarMaterial(1), [])
  const tyreMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#111318', roughness: 0.85 }), [])
  const rimMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c3cad3', metalness: 1, roughness: 0.22 }), [])
  const rimDarkMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#262b33', metalness: 0.9, roughness: 0.4 }), [])
  const mirrorMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: PAINT, metalness: 0.45, roughness: 0.26, clearcoat: 1 }), [])
  const spokes = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

  return (
    <group ref={carRef}>
      <mesh geometry={g.bodyLids} material={bodyMat} userData={{ part: 'body' }} />
      <mesh geometry={g.bodyWalls} material={bodyMat} userData={{ part: 'body' }} />
      <mesh geometry={g.cabinLids} material={cabinMat} userData={{ part: 'cabin' }} />
      <mesh geometry={g.cabinWalls} material={cabinMat} userData={{ part: 'cabin' }} />

      {MIRRORS.map((m) => (
        <group key={m.key} position={[0.9, 1.04, m.z * 0.84]} rotation={[0, m.z * 0.12, 0]}>
          <mesh material={rimDarkMat} userData={{ part: m.key }} position={[0.02, -0.04, -m.z * 0.02]}>
            <boxGeometry args={[0.08, 0.035, 0.1]} />
          </mesh>
          <RoundedBox args={[0.1, 0.11, 0.21]} radius={0.035} smoothness={4} material={mirrorMat} userData={{ part: m.key }} position={[0, 0, m.z * 0.1]} />
          <mesh userData={{ part: m.key }} position={[-0.051, 0, m.z * 0.1]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[0.16, 0.075]} />
            <meshStandardMaterial color="#1b2633" metalness={1} roughness={0.05} />
          </mesh>
        </group>
      ))}

      {WHEELS.map((w) => {
        const out = Math.sign(w.z)
        return (
          <group key={w.key} position={[w.x, AXLE_Y, w.z]}>
            <mesh geometry={g.tyre} material={tyreMat} userData={{ part: w.key }} />
            <mesh geometry={g.rimBarrel} material={rimDarkMat} userData={{ part: w.key }} />
            <mesh geometry={g.disc} material={rimDarkMat} userData={{ part: w.key }}
              position={[0, 0, out * 0.065]} rotation={[0, out > 0 ? 0 : Math.PI, 0]} />
            <mesh geometry={g.rimLip} material={rimMat} userData={{ part: w.key }} position={[0, 0, out * 0.108]} />
            <mesh geometry={g.hub} material={rimMat} userData={{ part: w.key }} position={[0, 0, out * 0.095]} />
            {spokes.map((i) => (
              <mesh key={i} geometry={g.spoke} material={rimMat} userData={{ part: w.key }}
                position={[0, 0, out * 0.085]} rotation={[0, 0, Math.floor(i / 2) * ((Math.PI * 2) / 5) + (i % 2 ? 0.13 : -0.13) + 0.3]} />
            ))}
          </group>
        )
      })}
    </group>
  )
}

const Y_AXIS = new THREE.Vector3(0, 0, 1)
const orient = (n) => new THREE.Quaternion().setFromUnitVectors(Y_AXIS, new THREE.Vector3(n.x, n.y, n.z).normalize())

// ── A damage pin on the panel: glowing ring, centre dot and a short stem
// along the surface normal. Its numbered badge lives in a plain DOM layer
// over the canvas (see BadgeProjector) so it stays crisp and clickable.
const Marker = ({ m, reduced }) => {
  const ring = useRef()
  const born = useRef(0)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => { born.current = performance.now(); invalidate() }, [invalidate])
  const q = useMemo(() => orient({ x: m.nx, y: m.ny, z: m.nz }), [m.nx, m.ny, m.nz])
  const pos = useMemo(() => [m.x, m.y, m.z], [m.x, m.y, m.z])

  useFrame(() => {
    if (!ring.current || reduced) return
    const t = (performance.now() - born.current) / 900
    if (t > 1) { ring.current.scale.setScalar(1); ring.current.material.opacity = 0.9; return }
    ring.current.scale.setScalar(1 + 2.2 * (1 - easeOutExpo(t)))
    ring.current.material.opacity = 0.9 * Math.min(1, t * 3)
    invalidate()
  })

  return (
    <group position={pos} quaternion={q}>
      <mesh ref={ring} position={[0, 0, 0.004]} renderOrder={2}>
        <ringGeometry args={[0.045, 0.062, 40]} />
        <meshBasicMaterial color="#ff3b4e" transparent opacity={0.9} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.004]} renderOrder={2}>
        <circleGeometry args={[0.022, 24]} />
        <meshBasicMaterial color="#ff5a6a" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.07]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.005, 0.005, 0.14, 8]} />
        <meshBasicMaterial color="#ff3b4e" toneMapped={false} />
      </mesh>
    </group>
  )
}

// ── Positions the DOM badges (children of badgeLayer, in marker order) over
// each pin's stem tip, and fades a badge out while the car is between it and
// the camera. Runs inside the render loop after the camera has moved, so the
// badges never lag the model.
const occlusionRay = new THREE.Raycaster()
const tmp = new THREE.Vector3()
const BadgeProjector = ({ markers, badgeLayer, carRef }) => {
  const heads = useMemo(() => markers.map((m) =>
    new THREE.Vector3(m.nx, m.ny, m.nz).normalize().multiplyScalar(0.16).add(new THREE.Vector3(m.x, m.y, m.z))), [markers])
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => { invalidate() }, [heads, invalidate])

  useFrame(({ camera, size }) => {
    const layer = badgeLayer?.current
    if (!layer || !carRef.current) return
    camera.updateMatrixWorld()
    heads.forEach((head, i) => {
      const el = layer.children[i]
      if (!el) return
      tmp.copy(head).project(camera)
      const x = ((tmp.x + 1) / 2) * size.width
      const y = ((1 - tmp.y) / 2) * size.height
      const dir = tmp.copy(head).sub(camera.position)
      const dist = dir.length()
      occlusionRay.set(camera.position, dir.divideScalar(dist))
      occlusionRay.far = dist - 0.02
      const blocked = occlusionRay.intersectObject(carRef.current, true).length > 0
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`
      el.style.opacity = blocked ? '0' : '1'
      el.style.pointerEvents = blocked ? 'none' : 'auto'
    })
  })
  return null
}

// ── Surface reticle that follows the pointer, showing exactly where a click
// will land before the user commits.
const Reticle = ({ reticleRef }) => (
  <group ref={reticleRef} visible={false}>
    <mesh position={[0, 0, 0.003]} renderOrder={3}>
      <ringGeometry args={[0.05, 0.058, 48]} />
      <meshBasicMaterial color="#4FA3EC" transparent opacity={0.95} depthWrite={false} toneMapped={false} />
    </mesh>
    <mesh position={[0, 0, 0.003]} renderOrder={3}>
      <circleGeometry args={[0.012, 16]} />
      <meshBasicMaterial color="#4FA3EC" toneMapped={false} />
    </mesh>
  </group>
)

// ── Camera: eases between presets along the orbit sphere (never through the
// car), plays a short dolly-in on load, and yields to the user instantly.
const CameraRig = ({ command, controlsRef, reduced }) => {
  const { camera, invalidate } = useThree()
  const anim = useRef(null)

  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height))
  useEffect(() => {
    if (!command) return
    const fit = Math.max(1, 1.5 / aspect)
    const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(TARGET))
    const to = new THREE.Spherical().setFromVector3(new THREE.Vector3(...command.dir).normalize().multiplyScalar(command.dist * fit))
    let dTheta = to.theta - from.theta
    if (dTheta > Math.PI) dTheta -= Math.PI * 2
    if (dTheta < -Math.PI) dTheta += Math.PI * 2
    anim.current = { from, dTheta, to, t0: performance.now(), dur: reduced ? 1 : command.dur ?? 850 }
    invalidate()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-run per command, not per resize
  }, [command, camera, invalidate, reduced])

  useEffect(() => {
    const c = controlsRef.current
    if (!c) return
    const stop = () => { anim.current = null }
    c.addEventListener('start', stop)
    return () => c.removeEventListener('start', stop)
  }, [controlsRef])

  useFrame(() => {
    const a = anim.current
    if (!a) return
    const k = easeOutExpo(Math.min(1, (performance.now() - a.t0) / a.dur))
    const s = new THREE.Spherical(
      THREE.MathUtils.lerp(a.from.radius, a.to.radius, k),
      THREE.MathUtils.lerp(a.from.phi, a.to.phi, k),
      a.from.theta + a.dTheta * k,
    )
    camera.position.copy(TARGET).add(new THREE.Vector3().setFromSpherical(s))
    camera.lookAt(TARGET)
    controlsRef.current?.update()
    if (k >= 1) anim.current = null
    invalidate()
  })
  return null
}

// Ground: soft turntable glow, fine orientation ring, and a chevron marking
// the front of the car so the user never loses their bearings.
const Stage = () => {
  const ticks = useMemo(() => {
    const pts = []
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2
      const r0 = 2.82
      const r1 = i % 6 === 0 ? 2.98 : 2.89
      pts.push(Math.cos(a) * r0, 0.002, Math.sin(a) * r0, Math.cos(a) * r1, 0.002, Math.sin(a) * r1)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    return geo
  }, [])
  const glow = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const ctx = c.getContext('2d')
    const grd = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
    grd.addColorStop(0, 'rgba(79,163,236,0.22)')
    grd.addColorStop(0.55, 'rgba(79,163,236,0.07)')
    grd.addColorStop(1, 'rgba(79,163,236,0)')
    ctx.fillStyle = grd
    ctx.fillRect(0, 0, 256, 256)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [])
  const chevron = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(0, 0.16); s.lineTo(0.2, -0.06); s.lineTo(0.12, -0.06); s.lineTo(0, 0.07); s.lineTo(-0.12, -0.06); s.lineTo(-0.2, -0.06); s.closePath()
    return new THREE.ShapeGeometry(s)
  }, [])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
        <planeGeometry args={[8, 8]} />
        <meshBasicMaterial map={glow} transparent depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <ringGeometry args={[2.78, 2.79, 128]} />
        <meshBasicMaterial color="#4FA3EC" transparent opacity={0.35} depthWrite={false} />
      </mesh>
      <lineSegments geometry={ticks}>
        <lineBasicMaterial color="#4FA3EC" transparent opacity={0.28} depthWrite={false} />
      </lineSegments>
      <mesh geometry={chevron} rotation={[-Math.PI / 2, 0, -Math.PI / 2]} position={[3.18, 0.003, 0]}>
        <meshBasicMaterial color="#4FA3EC" transparent opacity={0.85} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

const Scene = ({ markers, readOnly, onAdd, onHover, command, badgeLayer, reduced }) => {
  const carRef = useRef()
  const reticle = useRef()
  const controls = useRef()
  const hoverZone = useRef('')
  const invalidate = useThree((s) => s.invalidate)

  const hitInfo = (e) => {
    const n = e.face.normal.clone().transformDirection(e.object.matrixWorld)
    return { p: e.point, n, part: e.object.userData.part }
  }

  const handleMove = (e) => {
    if (readOnly) return
    e.stopPropagation()
    const { p, n, part } = hitInfo(e)
    const r = reticle.current
    if (r) {
      r.visible = true
      r.position.copy(p)
      r.quaternion.copy(orient(n))
    }
    const zone = describePoint(part, p, n)
    if (zone !== hoverZone.current) { hoverZone.current = zone; onHover(zone) }
    document.body.style.cursor = 'crosshair'
    invalidate()
  }
  const handleOut = () => {
    if (reticle.current) reticle.current.visible = false
    if (hoverZone.current) { hoverZone.current = ''; onHover('') }
    document.body.style.cursor = ''
    invalidate()
  }
  useEffect(() => () => { document.body.style.cursor = '' }, [])

  const handleClick = (e) => {
    e.stopPropagation()
    if (readOnly || e.delta > 6) return // a drag to rotate is not a mark
    const { p, n, part } = hitInfo(e)
    const r3 = (v) => Math.round(v * 1000) / 1000
    onAdd({
      view: '3d',
      x: r3(p.x), y: r3(p.y), z: r3(p.z),
      nx: r3(n.x), ny: r3(n.y), nz: r3(n.z),
      zone: describePoint(part, p, n),
      note: '',
    })
  }

  return (
    <>
      <CameraRig command={command} controlsRef={controls} reduced={reduced} />
      <OrbitControls
        ref={controls}
        makeDefault
        target={ORBIT_TARGET}
        enablePan={false}
        enableDamping
        dampingFactor={0.09}
        rotateSpeed={0.7}
        minDistance={4.2}
        maxDistance={16}
        minPolarAngle={0.05}
        maxPolarAngle={Math.PI / 2 - 0.04}
      />

      <ambientLight intensity={0.15} />
      <directionalLight position={[4, 7, 3]} intensity={1.2} />
      <directionalLight position={[-5, 3, -4]} intensity={0.6} color="#9cc7f2" />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.6} position={[0, 5, -0.9]} rotation-x={Math.PI / 2} scale={[10, 0.5, 1]} />
        <Lightformer form="rect" intensity={2.6} position={[0, 5, 0.9]} rotation-x={Math.PI / 2} scale={[10, 0.5, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[0, 2, 6]} scale={[12, 1.2, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[0, 2, -6]} rotation-y={Math.PI} scale={[12, 1.2, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#7fb9ff" position={[7, 1.5, 0]} rotation-y={-Math.PI / 2} scale={[8, 1, 1]} />
        <Lightformer form="rect" intensity={0.9} position={[-7, 1.5, 0]} rotation-y={Math.PI / 2} scale={[8, 1, 1]} />
        <Lightformer form="ring" intensity={1.4} color="#4FA3EC" position={[3, 4, -4]} scale={2} />
      </Environment>

      <group onPointerMove={handleMove} onPointerOut={handleOut} onClick={handleClick}>
        <Bvh firstHitOnly>
          <Car carRef={carRef} />
        </Bvh>
      </group>
      <Reticle reticleRef={reticle} />

      {markers.map((m) => (
        <Marker key={`${m.x},${m.y},${m.z}`} m={m} reduced={reduced} />
      ))}
      <BadgeProjector markers={markers} badgeLayer={badgeLayer} carRef={carRef} />

      <Stage />
      <ContactShadows position={[0, 0.004, 0]} scale={7} resolution={512} blur={2.4} opacity={0.75} far={1.6} frames={1} color="#000814" />
    </>
  )
}

/**
 * WebGL scene for the 3D damage map. Rendered on demand (no idle frame loop)
 * so it costs nothing while the user fills in the rest of the form.
 */
const DamageScene = memo((props) => {
  const [reduced] = useState(prefersReducedMotion)
  const start = VIEW_PRESETS[0]
  const initial = useMemo(() => {
    const d = new THREE.Vector3(...start.dir).normalize()
    // Load-in: begin wider and further round, then dolly to the 3/4 view.
    const from = reduced ? d.multiplyScalar(start.dist) : d.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.9).multiplyScalar(start.dist + 3)
    return from.add(TARGET).toArray()
  }, [reduced, start])

  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ fov: 30, near: 0.1, far: 60, position: initial }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05 }}
      aria-label="3D vehicle model"
    >
      <Scene {...props} reduced={reduced} />
    </Canvas>
  )
})

export default DamageScene
