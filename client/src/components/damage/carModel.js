import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// ── Procedural sedan, built in metres. Car-local axes:
//    +x = front of the car, +y = up, +z = the car's RIGHT side (the driver's
//    right when seated facing forward), -z = LEFT.
// The car sits at the scene origin and never moves, so a damage marker's
// world position is also its car-local position — saved coordinates always
// land on the same panel no matter how the camera was turned when marked.

export const WHEEL_R = 0.345
export const AXLE_Y = 0.345
export const FRONT_AXLE_X = 1.4
export const REAR_AXLE_X = -1.38
export const WHEEL_Z = 0.79

const BODY = { bevelSize: 0.09, bevelThickness: 0.24, halfWidth: 0.92 }
const CABIN = { bevelSize: 0.08, bevelThickness: 0.28, halfWidth: 0.72 }

// Arch hole radius before the bevel grows the outline inward by bevelSize.
const ARCH_R = 0.5
const ARCH_A = Math.asin((AXLE_Y - 0.245) / ARCH_R)

const bodyProfile = () => {
  const s = new THREE.Shape()
  s.moveTo(2.1, 0.245)
  s.bezierCurveTo(2.25, 0.26, 2.31, 0.38, 2.31, 0.5) // front bumper
  s.bezierCurveTo(2.31, 0.6, 2.27, 0.66, 2.13, 0.69) // nose
  s.bezierCurveTo(1.8, 0.77, 1.4, 0.85, 1.04, 0.89) // bonnet
  s.bezierCurveTo(0.2, 0.92, -1.0, 0.95, -1.8, 0.96) // belt line under the cabin
  s.bezierCurveTo(-2.0, 0.965, -2.16, 0.955, -2.25, 0.92) // boot lid
  s.bezierCurveTo(-2.31, 0.86, -2.33, 0.7, -2.32, 0.52) // tail
  s.bezierCurveTo(-2.3, 0.36, -2.24, 0.26, -2.1, 0.245) // rear bumper
  s.absarc(REAR_AXLE_X, AXLE_Y, ARCH_R, Math.PI + ARCH_A, -ARCH_A, true)
  s.absarc(FRONT_AXLE_X, AXLE_Y, ARCH_R, Math.PI + ARCH_A, -ARCH_A, true)
  s.closePath()
  return s
}

const cabinProfile = () => {
  const s = new THREE.Shape()
  s.moveTo(1.14, 0.84)
  s.lineTo(1.08, 0.9)
  s.bezierCurveTo(0.74, 1.06, 0.46, 1.26, 0.14, 1.32) // windscreen
  s.bezierCurveTo(-0.26, 1.37, -0.68, 1.36, -0.94, 1.3) // roof
  s.bezierCurveTo(-1.3, 1.2, -1.62, 1.03, -1.92, 0.94) // rear glass
  s.lineTo(-1.88, 0.84)
  s.closePath()
  return s
}

// Extrude a side profile across the car's width. The flat side "lids" keep
// their exact flat normals; the walls (bonnet, roof, bumpers, rounded edges)
// get smooth normals, so curved panels shade like pressed metal rather than
// facets.
const extrudeSmooth = (shape, { bevelSize, bevelThickness, halfWidth }) => {
  const dense = new THREE.Shape(shape.getSpacedPoints(260))
  const depth = halfWidth * 2 - bevelThickness * 2
  const geo = new THREE.ExtrudeGeometry(dense, {
    depth, steps: 1, curveSegments: 1,
    bevelEnabled: true, bevelSize, bevelThickness, bevelSegments: 8,
  })
  geo.translate(0, 0, -depth / 2)
  const [lids, walls] = geo.groups
  const pick = (g) => {
    const out = new THREE.BufferGeometry()
    const pos = geo.attributes.position.array.slice(g.start * 3, (g.start + g.count) * 3)
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return out
  }
  const lidGeo = pick(lids)
  lidGeo.computeVertexNormals()
  let wallGeo = mergeVertices(pick(walls), 1e-4)
  wallGeo.computeVertexNormals()
  wallGeo = wallGeo.toNonIndexed()
  geo.dispose()
  return [lidGeo, wallGeo]
}

let cache = null
export const buildCarGeometry = () => {
  if (cache) return cache
  const [bodyLids, bodyWalls] = extrudeSmooth(bodyProfile(), BODY)
  const [cabinLids, cabinWalls] = extrudeSmooth(cabinProfile(), CABIN)

  // Tyre: lathe a rounded sidewall section around the axle.
  const t = [
    [0.24, -0.128], [0.3, -0.134], [0.33, -0.12], [0.343, -0.09], [WHEEL_R, -0.05],
    [WHEEL_R, 0.05], [0.343, 0.09], [0.33, 0.12], [0.3, 0.134], [0.24, 0.128],
  ].map(([r, y]) => new THREE.Vector2(r, y))
  const tyre = new THREE.LatheGeometry(t, 56)
  tyre.rotateX(Math.PI / 2)

  const rimBarrel = new THREE.CylinderGeometry(0.245, 0.245, 0.22, 48, 1, true)
  rimBarrel.rotateX(Math.PI / 2)
  const rimLip = new THREE.TorusGeometry(0.24, 0.011, 10, 64)
  const hub = new THREE.CylinderGeometry(0.055, 0.06, 0.05, 24)
  hub.rotateX(Math.PI / 2)
  const spoke = new THREE.BoxGeometry(0.19, 0.022, 0.028)
  spoke.translate(0.135, 0, 0)
  const disc = new THREE.CircleGeometry(0.235, 48)

  cache = { bodyLids, bodyWalls, cabinLids, cabinWalls, tyre, rimBarrel, rimLip, hub, spoke, disc }
  return cache
}

export const WHEELS = [
  { key: 'wheel-fr', x: FRONT_AXLE_X, z: WHEEL_Z },
  { key: 'wheel-fl', x: FRONT_AXLE_X, z: -WHEEL_Z },
  { key: 'wheel-rr', x: REAR_AXLE_X, z: WHEEL_Z },
  { key: 'wheel-rl', x: REAR_AXLE_X, z: -WHEEL_Z },
]

export const MIRRORS = [
  { key: 'mirror-r', z: 1 },
  { key: 'mirror-l', z: -1 },
]

// ── Panel layout, shared by the paint shader and the part-naming logic so a
// marker's label always matches the panel drawn under it.
export const SEAMS = { frontDoor: 1.0, bPillar: -0.22, rearDoor: -1.02 }
// Painted roof panel between the windscreen header and the rear-glass header.
const ROOF_X = [-0.9, 0.1]
const HEADLIGHT = { y: [0.535, 0.645], z: [0.36, 0.86] }
const TAILLIGHT = { y: [0.74, 0.86], z: [0.52, 0.88] }
const TRIM_Y = 0.335

// GLSL ES 3 has no int-to-float promotion: always print a decimal point.
const f = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n))

const glsl = `
uniform int uPart;
uniform vec3 uGlass;
uniform vec3 uTrim;
uniform vec3 uSignal;
varying vec3 vLocalPos;
varying vec3 vLocalNormal;

float aaBand(float v, float a, float b) {
  float w = max(fwidth(v), 1e-4);
  return smoothstep(a - w, a + w, v) * (1.0 - smoothstep(b - w, b + w, v));
}
float aaLine(float v, float c, float width) {
  float w = max(fwidth(v), 1e-4);
  return 1.0 - smoothstep(width * 0.5, width * 0.5 + w, abs(v - c));
}

void styleSurface(vec3 p, vec3 n, inout vec3 col, inout float rough, inout float metal, inout vec3 emit) {
  float az = abs(p.z);
  if (uPart == 1) {
    // Cabin: tinted glass all round, painted roof panel, gloss-black B-pillar.
    float roof = smoothstep(0.5, 0.64, n.y) * aaBand(p.x, ${f(ROOF_X[0])}, ${f(ROOF_X[1])});
    float side = step(0.75, abs(n.z));
    float bp = aaBand(p.x, ${f(SEAMS.bPillar - 0.05)}, ${f(SEAMS.bPillar + 0.04)}) * side;
    vec3 glass = mix(uGlass, vec3(0.012, 0.016, 0.022), bp);
    col = mix(glass, col, roof);
    rough = mix(0.05, rough, roof);
    metal = mix(0.15, metal, roof);
    return;
  }
  float fwd = step(0.35, n.x) * step(1.85, p.x);
  float aft = step(0.35, -n.x) * step(p.x, -1.95);
  float flank = step(0.75, abs(n.z));
  float top = step(0.5, n.y);

  // Lower cladding + wheel-arch liners in satin trim.
  float trim = 1.0 - smoothstep(${f(TRIM_Y - 0.006)}, ${f(TRIM_Y + 0.006)}, p.y);
  float liner = (1.0 - step(0.48, min(length(p.xy - vec2(${f(FRONT_AXLE_X)}, ${f(AXLE_Y)})), length(p.xy - vec2(${f(REAR_AXLE_X)}, ${f(AXLE_Y)}))))) * (1.0 - step(0.7, abs(n.z)));
  float t = max(trim, liner);
  col = mix(col, uTrim, t);
  rough = mix(rough, 0.55, t);

  // Grille.
  float grille = fwd * aaBand(p.y, 0.33, 0.5) * aaBand(az, -1.0, 0.6);
  float slat = step(0.6, fract(p.y / 0.034));
  col = mix(col, mix(vec3(0.02, 0.025, 0.035), vec3(0.09, 0.1, 0.12), slat), grille);
  rough = mix(rough, 0.35, grille);

  // Headlights: smoked housing, lit lens, signal-blue DRL strip.
  float hlHouse = fwd * aaBand(p.y, ${f(HEADLIGHT.y[0])}, ${f(HEADLIGHT.y[1])}) * aaBand(az, ${f(HEADLIGHT.z[0])}, ${f(HEADLIGHT.z[1])});
  float hlLens = fwd * aaBand(p.y, 0.55, 0.615) * aaBand(az, 0.5, 0.8);
  float drl = fwd * aaBand(p.y, 0.622, 0.636) * aaBand(az, 0.39, 0.85);
  col = mix(col, vec3(0.03, 0.04, 0.06), hlHouse);
  col = mix(col, vec3(0.85, 0.9, 1.0), hlLens);
  rough = mix(rough, 0.08, hlHouse);
  emit += vec3(0.55, 0.62, 0.75) * hlLens + uSignal * 2.2 * drl;

  // Tail: full-width light bar, wraparound clusters, number plate.
  float bar = aft * aaBand(p.y, 0.8, 0.818) * aaBand(az, -1.0, 0.88);
  float tl = aft * aaBand(p.y, ${f(TAILLIGHT.y[0])}, ${f(TAILLIGHT.y[1])}) * aaBand(az, ${f(TAILLIGHT.z[0])}, ${f(TAILLIGHT.z[1])});
  float lit = max(bar, tl);
  col = mix(col, vec3(0.35, 0.02, 0.04), lit);
  rough = mix(rough, 0.1, lit);
  emit += vec3(1.0, 0.06, 0.1) * (1.4 * bar + 0.9 * tl);
  float plate = aft * aaBand(p.y, 0.47, 0.6) * aaBand(az, -1.0, 0.27);
  col = mix(col, vec3(0.86, 0.88, 0.9), plate);
  rough = mix(rough, 0.6, plate);

  // Shut lines: doors on the flanks, bonnet and boot lid on top.
  float seam = flank * (
      aaLine(p.x, ${f(SEAMS.frontDoor)}, 0.007) * step(0.55, p.y)
    + aaLine(p.x, ${f(SEAMS.bPillar)}, 0.007) * step(0.3, p.y)
    + aaLine(p.x, ${f(SEAMS.rearDoor)}, 0.007) * step(0.62, p.y));
  seam += top * step(1.02, p.x) * aaLine(az, 0.7, 0.007);
  seam += top * step(p.x, -1.8) * aaLine(az, 0.72, 0.007);
  seam += top * aaLine(p.x, 1.03, 0.007) * step(az, 0.72);
  float handle = flank * aaBand(p.y, 0.83, 0.86) * (aaBand(p.x, 0.5, 0.66) + aaBand(p.x, -0.76, -0.6));
  col = mix(col, vec3(0.05, 0.06, 0.08), clamp(seam, 0.0, 1.0) * 0.85);
  col = mix(col, uTrim, handle);
  // Pressed shoulder crease: a lit upper edge over a shadowed lower one.
  col *= 1.0 + 0.08 * flank * aaBand(p.y, 0.712, 0.724) - 0.12 * flank * aaBand(p.y, 0.698, 0.712);
}
`

// MeshPhysicalMaterial (clear-coated paint) with the panel layout painted in
// by the fragment shader — crisp, anti-aliased details at any zoom without
// extra geometry or textures to download.
export const PAINT = '#eceff3'
export const makeCarMaterial = (part, { paint = PAINT } = {}) => {
  const mat = new THREE.MeshPhysicalMaterial({
    color: paint, metalness: 0.45, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.05,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uPart = { value: part }
    shader.uniforms.uGlass = { value: new THREE.Color('#0b1524') }
    shader.uniforms.uTrim = { value: new THREE.Color('#1a1e25') }
    shader.uniforms.uSignal = { value: new THREE.Color('#4FA3EC') }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocalPos;\nvarying vec3 vLocalNormal;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvLocalNormal = objectNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocalPos = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + glsl)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 sCol = diffuseColor.rgb; float sRough = roughness; float sMetal = metalness; vec3 sEmit = vec3(0.0);
        styleSurface(vLocalPos, normalize(vLocalNormal), sCol, sRough, sMetal, sEmit);
        diffuseColor.rgb = sCol;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = sRough;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = sMetal;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += sEmit;')
  }
  mat.customProgramCacheKey = () => `car-${part}`
  return mat
}

// ── Part naming. "Left"/"Right" are from the driver's seat facing forward.
const within = (v, [a, b]) => v >= a && v <= b
const sideOf = (z) => (z < 0 ? 'Left' : 'Right')

export const describePoint = (part, p, n) => {
  const side = sideOf(p.z)
  const az = Math.abs(p.z)
  if (part?.startsWith('wheel-')) {
    const front = part[6] === 'f'
    return `${front ? 'Front' : 'Rear'} ${part[7] === 'l' ? 'left' : 'right'} wheel`
  }
  if (part?.startsWith('mirror-')) return `${part.endsWith('l') ? 'Left' : 'Right'} wing mirror`

  if (part === 'cabin') {
    if (n.y > 0.5 && within(p.x, ROOF_X)) return 'Roof'
    if (n.x > 0.35) return 'Windscreen'
    if (n.x < -0.35) return 'Rear windscreen'
    return `${side} ${p.x > SEAMS.bPillar ? 'front' : 'rear'} window`
  }

  if (n.x > 0.35 && p.x > 1.85) {
    if (within(p.y, HEADLIGHT.y) && within(az, HEADLIGHT.z)) return `${side} headlight`
    if (p.y > HEADLIGHT.y[1] + 0.025) return 'Bonnet (leading edge)'
    if (az > 0.6) return `Front bumper, ${side.toLowerCase()} corner`
    return within(p.y, [0.33, 0.5]) && az < 0.6 ? 'Front grille' : 'Front bumper'
  }
  if (n.x < -0.35 && p.x < -1.95) {
    if (within(p.y, TAILLIGHT.y) && within(az, TAILLIGHT.z)) return `${side} tail light`
    if (p.y > 0.86) return 'Boot lid'
    if (az > 0.6) return `Rear bumper, ${side.toLowerCase()} corner`
    return 'Rear bumper'
  }
  if (n.y > 0.5) {
    if (p.x > 1.02) return 'Bonnet'
    if (p.x < -1.8) return 'Boot lid'
  }
  if (p.y < TRIM_Y && Math.abs(n.z) > 0.5 && p.x < 1.85 && p.x > -1.95) return `${side} sill`
  if (p.x > SEAMS.frontDoor) return `${side} front fender`
  if (p.x > SEAMS.bPillar) return `${side} front door`
  if (p.x > SEAMS.rearDoor) return `${side} rear door`
  return `${side} rear quarter panel`
}
