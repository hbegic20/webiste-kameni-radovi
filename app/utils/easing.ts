export function backOut(t: number, s = 1.70158): number {
  const x = t - 1
  return x * x * ((s + 1) * x + s) + 1
}

export function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t) * (1 - t)
}

export function inOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}
