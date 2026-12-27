export interface Vec3 {
  readonly x: number
  readonly y: number
  readonly z: number
}

export interface Quat {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly w: number
}

export const VEC3_ZERO: Vec3 = { x: 0, y: 0, z: 0 }
export const VEC3_X: Vec3 = { x: 1, y: 0, z: 0 }
export const VEC3_Y: Vec3 = { x: 0, y: 1, z: 0 }
export const VEC3_Z: Vec3 = { x: 0, y: 0, z: 1 }
export const QUAT_IDENTITY: Quat = { x: 0, y: 0, z: 0, w: 1 }

export function vec3(x: number, y: number, z: number): Vec3 {
  return { x, y, z }
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI
}

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(edge1 - edge0, 1e-6), 0, 1)
  return t * t * (3 - 2 * t)
}

export function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }
}

export function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }
}

export function scale(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s }
}

export function addScaled(a: Vec3, b: Vec3, s: number): Vec3 {
  return { x: a.x + b.x * s, y: a.y + b.y * s, z: a.z + b.z * s }
}

export function neg(v: Vec3): Vec3 {
  return { x: -v.x, y: -v.y, z: -v.z }
}

export function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z
}

export function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  }
}

export function lenSq(v: Vec3): number {
  return v.x * v.x + v.y * v.y + v.z * v.z
}

export function len(v: Vec3): number {
  return Math.sqrt(lenSq(v))
}

export function dist(a: Vec3, b: Vec3): number {
  return len(sub(a, b))
}

export function norm(v: Vec3, fallback: Vec3 = VEC3_Y): Vec3 {
  const l = len(v)
  if (l < 1e-7) return fallback
  return { x: v.x / l, y: v.y / l, z: v.z / l }
}

export function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  }
}

export function projectOnPlane(v: Vec3, planeNormal: Vec3): Vec3 {
  return addScaled(v, planeNormal, -dot(v, planeNormal))
}

export function angleBetweenDeg(a: Vec3, b: Vec3): number {
  const na = norm(a)
  const nb = norm(b)
  return radToDeg(Math.acos(clamp(dot(na, nb), -1, 1)))
}

export function quatNorm(q: Quat): Quat {
  const l = Math.sqrt(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w)
  if (l < 1e-8) return QUAT_IDENTITY
  return { x: q.x / l, y: q.y / l, z: q.z / l, w: q.w / l }
}

export function quatMul(a: Quat, b: Quat): Quat {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  }
}

export function quatConj(q: Quat): Quat {
  return { x: -q.x, y: -q.y, z: -q.z, w: q.w }
}

export function rotateVec3(q: Quat, v: Vec3): Vec3 {
  const ux = q.x
  const uy = q.y
  const uz = q.z
  const s = q.w
  const dotUV = ux * v.x + uy * v.y + uz * v.z
  const dotUU = ux * ux + uy * uy + uz * uz
  const cx = uy * v.z - uz * v.y
  const cy = uz * v.x - ux * v.z
  const cz = ux * v.y - uy * v.x
  return {
    x: 2 * dotUV * ux + (s * s - dotUU) * v.x + 2 * s * cx,
    y: 2 * dotUV * uy + (s * s - dotUU) * v.y + 2 * s * cy,
    z: 2 * dotUV * uz + (s * s - dotUU) * v.z + 2 * s * cz,
  }
}

export function quatFromAxisAngle(axis: Vec3, rad: number): Quat {
  const a = norm(axis)
  const half = rad * 0.5
  const s = Math.sin(half)
  return { x: a.x * s, y: a.y * s, z: a.z * s, w: Math.cos(half) }
}

/**
 * Right-handed Euler Y (yaw) -> X (pitch) -> Z (roll) in degrees.
 * +X = athlete left, +Y = up, +Z = athlete forward (chest).
 * Positive pitch tilts torso forward (+Z down toward floor), positive yaw turns left, positive roll tilts right side down.
 */
export function quatFromEulerYXZDeg(
  yawDeg: number,
  pitchDeg: number,
  rollDeg: number,
): Quat {
  const qy = quatFromAxisAngle(VEC3_Y, degToRad(yawDeg))
  const qx = quatFromAxisAngle(VEC3_X, degToRad(pitchDeg))
  const qz = quatFromAxisAngle(VEC3_Z, degToRad(rollDeg))
  return quatNorm(quatMul(quatMul(qy, qx), qz))
}

/**
 * Converts a right-handed orthonormal 3x3 basis (columns bX, bY, bZ) into a unit quaternion.
 */
export function quatFromBasis(bX: Vec3, bY: Vec3, bZ: Vec3): Quat {
  const m00 = bX.x
  const m01 = bY.x
  const m02 = bZ.x
  const m10 = bX.y
  const m11 = bY.y
  const m12 = bZ.y
  const m20 = bX.z
  const m21 = bY.z
  const m22 = bZ.z
  const trace = m00 + m11 + m22

  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1.0)
    return quatNorm({
      w: 0.25 / s,
      x: (m21 - m12) * s,
      y: (m02 - m20) * s,
      z: (m10 - m01) * s,
    })
  }
  if (m00 > m11 && m00 > m22) {
    const s = 2.0 * Math.sqrt(1.0 + m00 - m11 - m22)
    return quatNorm({
      w: (m21 - m12) / s,
      x: 0.25 * s,
      y: (m01 + m10) / s,
      z: (m02 + m20) / s,
    })
  }
  if (m11 > m22) {
    const s = 2.0 * Math.sqrt(1.0 + m11 - m00 - m22)
    return quatNorm({
      w: (m02 - m20) / s,
      x: (m01 + m10) / s,
      y: 0.25 * s,
      z: (m12 + m21) / s,
    })
  }
  const s = 2.0 * Math.sqrt(1.0 + m22 - m00 - m11)
  return quatNorm({
    w: (m10 - m01) / s,
    x: (m02 + m20) / s,
    y: (m12 + m21) / s,
    z: 0.25 * s,
  })
}

/**
 * Builds a right-handed quaternion whose local +Y points along `dirY`
 * and whose local +Z aligns as closely as possible with `hintZ`.
 */
export function quatFromYAndHintZ(dirY: Vec3, hintZ: Vec3): Quat {
  const bY = norm(dirY, VEC3_Y)
  let projZ = projectOnPlane(hintZ, bY)
  if (lenSq(projZ) < 1e-6) {
    const alt = Math.abs(bY.x) < 0.9 ? VEC3_X : VEC3_Z
    projZ = projectOnPlane(alt, bY)
  }
  const bZ = norm(projZ, VEC3_Z)
  const bX = norm(cross(bY, bZ), VEC3_X)
  const orthoZ = norm(cross(bX, bY), bZ)
  return quatFromBasis(bX, bY, orthoZ)
}

export interface TimedScalarKey {
  readonly t: number
  readonly v: number
}

/**
 * Monotone-friendly periodic cubic Hermite interpolation over closed loop u in [0, 1).
 * Prevents overshoot/wobble at phase reversals (e.g., peak Up-Dog or Pike).
 */
export function evalPeriodicTrack(
  keys: readonly TimedScalarKey[],
  u: number,
): number {
  const n = keys.length
  if (n === 0) return 0
  if (n === 1) return keys[0].v

  const w = ((u % 1) + 1) % 1
  let i1 = 0
  for (let i = 0; i < n; i += 1) {
    const tNext = i + 1 < n ? keys[i + 1].t : 1.0
    if (w >= keys[i].t && w < tNext) {
      i1 = i
      break
    }
  }
  const i0 = (i1 - 1 + n) % n
  const i2 = (i1 + 1) % n
  const i3 = (i1 + 2) % n

  const t1 = keys[i1].t
  const t2 = i1 + 1 < n ? keys[i1 + 1].t : 1.0
  const dtCurr = Math.max(t2 - t1, 1e-4)
  const s = clamp((w - t1) / dtCurr, 0, 1)

  const dtPrev = Math.max(
    i1 > 0 ? keys[i1].t - keys[i0].t : 1.0 - keys[i0].t,
    1e-4,
  )
  const dtNext = Math.max(
    i2 + 1 < n ? keys[i3].t - keys[i2].t : 1.0 - keys[i2].t,
    1e-4,
  )

  const p0 = keys[i0].v
  const p1 = keys[i1].v
  const p2 = keys[i2].v
  const p3 = keys[i3].v

  const dPrev = (p1 - p0) / dtPrev
  const dCurr = (p2 - p1) / dtCurr
  const dNext = (p3 - p2) / dtNext

  const m1 = dPrev * dCurr <= 0 ? 0 : 0.5 * (dPrev + dCurr) * dtCurr
  const m2 = dCurr * dNext <= 0 ? 0 : 0.5 * (dCurr + dNext) * dtCurr

  const s2 = s * s
  const s3 = s2 * s
  return (
    (2 * s3 - 3 * s2 + 1) * p1 +
    (s3 - 2 * s2 + s) * m1 +
    (-2 * s3 + 3 * s2) * p2 +
    (s3 - s2) * m2
  )
}

/**
 * Evaluates a keyed dictionary of numeric channels with monotone-friendly periodic Hermite splines.
 */
export function evalPeriodicRecord<T extends { readonly t: number }>(
  keys: readonly T[],
  u: number,
): T {
  const n = keys.length
  const w = ((u % 1) + 1) % 1
  let i1 = 0
  for (let i = 0; i < n; i += 1) {
    const tNext = i + 1 < n ? keys[i + 1].t : 1.0
    if (w >= keys[i].t && w < tNext) {
      i1 = i
      break
    }
  }
  const i0 = (i1 - 1 + n) % n
  const i2 = (i1 + 1) % n
  const i3 = (i1 + 2) % n

  const t1 = keys[i1].t
  const t2 = i1 + 1 < n ? keys[i1 + 1].t : 1.0
  const dtCurr = Math.max(t2 - t1, 1e-4)
  const s = clamp((w - t1) / dtCurr, 0, 1)
  const dtPrev = Math.max(
    i1 > 0 ? keys[i1].t - keys[i0].t : 1.0 - keys[i0].t,
    1e-4,
  )
  const dtNext = Math.max(
    i2 + 1 < n ? keys[i3].t - keys[i2].t : 1.0 - keys[i2].t,
    1e-4,
  )

  const s2 = s * s
  const s3 = s2 * s
  const h00 = 2 * s3 - 3 * s2 + 1
  const h10 = s3 - 2 * s2 + s
  const h01 = -2 * s3 + 3 * s2
  const h11 = s3 - s2

  const k0 = keys[i0] as Record<string, number>
  const k1 = keys[i1] as Record<string, number>
  const k2 = keys[i2] as Record<string, number>
  const k3 = keys[i3] as Record<string, number>
  const out: Record<string, number> = { t: w }
  for (const prop of Object.keys(k1)) {
    if (prop === 't') continue
    const p0 = k0[prop]
    const p1 = k1[prop]
    const p2 = k2[prop]
    const p3 = k3[prop]
    const dPrev = (p1 - p0) / dtPrev
    const dCurr = (p2 - p1) / dtCurr
    const dNext = (p3 - p2) / dtNext
    const m1 = dPrev * dCurr <= 0 ? 0 : 0.5 * (dPrev + dCurr) * dtCurr
    const m2 = dCurr * dNext <= 0 ? 0 : 0.5 * (dCurr + dNext) * dtCurr
    out[prop] = h00 * p1 + h10 * m1 + h01 * p2 + h11 * m2
  }
  return out as T
}

export interface CurveSample3D {
  readonly pos: Vec3
  readonly tangent: Vec3
}

/**
 * Evaluates a smooth uniform Catmull-Rom spline through 3D control points at s in [0, 1].
 */
export function sampleCatmullRom3D(
  points: readonly Vec3[],
  s: number,
): CurveSample3D {
  const n = points.length
  if (n < 2) {
    return { pos: points[0] ?? VEC3_ZERO, tangent: VEC3_Y }
  }
  const tClamped = clamp(s, 0, 1)
  const scaled = tClamped * (n - 1)
  const seg = Math.min(Math.floor(scaled), n - 2)
  const u = scaled - seg

  const p0 = points[Math.max(0, seg - 1)]
  const p1 = points[seg]
  const p2 = points[seg + 1]
  const p3 = points[Math.min(n - 1, seg + 2)]

  const u2 = u * u
  const u3 = u2 * u

  const pos: Vec3 = {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * u +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * u2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * u3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * u +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * u2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * u3),
    z:
      0.5 *
      (2 * p1.z +
        (-p0.z + p2.z) * u +
        (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * u2 +
        (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * u3),
  }

  const dPos: Vec3 = {
    x:
      0.5 *
      (-p0.x +
        p2.x +
        2 * (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * u +
        3 * (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * u2),
    y:
      0.5 *
      (-p0.y +
        p2.y +
        2 * (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * u +
        3 * (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * u2),
    z:
      0.5 *
      (-p0.z +
        p2.z +
        2 * (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * u +
        3 * (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * u2),
  }

  return { pos, tangent: norm(dPos, norm(sub(p2, p1))) }
}
