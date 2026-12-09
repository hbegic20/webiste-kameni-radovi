import type Lenis from 'lenis'

export function useLenis() {
  return useState<Lenis | null>('lenis', () => null)
}
