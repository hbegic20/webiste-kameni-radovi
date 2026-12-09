export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

export function segment(p: number, from: number, to: number): number {
  return clamp01((p - from) / (to - from))
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}
