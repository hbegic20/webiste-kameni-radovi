import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { MOTION_QUERIES } from './useMotionPrefs'

export type ScrollTarget = string | HTMLElement | number

export interface ScrollOptions {
  offset?: number
  immediate?: boolean
}

const instance = shallowRef<Lenis | null>(null)
let tick: ((time: number) => void) | null = null

function navOffset(): number {
  const value = getComputedStyle(document.documentElement).getPropertyValue('--nav-h')
  return -(Number.parseFloat(value) || 0)
}

function resolveTop(target: ScrollTarget, offset: number): number | null {
  if (typeof target === 'number') return target + offset
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
  if (!el) return null
  return el.getBoundingClientRect().top + window.scrollY + offset
}

function scrollTo(target: ScrollTarget, options: ScrollOptions = {}) {
  const isElementTarget = typeof target !== 'number'
  const offset = options.offset ?? (isElementTarget ? navOffset() : 0)
  const lenis = instance.value
  if (lenis) {
    lenis.scrollTo(target, { offset, immediate: options.immediate })
    return
  }
  const top = resolveTop(target, offset)
  if (top !== null) window.scrollTo({ top, behavior: 'instant' })
}

function onAnchorClick(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]')
  if (!link) return
  const hash = link.getAttribute('href')
  if (!hash || hash === '#') return
  const el = document.getElementById(decodeURIComponent(hash.slice(1)))
  if (!el) return
  event.preventDefault()
  scrollTo(el)
  history.replaceState(history.state, '', hash)
}

function start() {
  if (instance.value) return
  const lenis = new Lenis({ autoRaf: false })
  lenis.on('scroll', ScrollTrigger.update)
  tick = time => lenis.raf(time * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)
  instance.value = lenis
}

function stop() {
  const lenis = instance.value
  if (!lenis) return
  if (tick) gsap.ticker.remove(tick)
  tick = null
  gsap.ticker.lagSmoothing(500, 33)
  lenis.destroy()
  instance.value = null
}

export function setupLenis(): () => void {
  const reduced = window.matchMedia(MOTION_QUERIES.reduced)
  const apply = () => (reduced.matches ? stop() : start())
  apply()
  reduced.addEventListener('change', apply)
  document.addEventListener('click', onAnchorClick)
  return () => {
    reduced.removeEventListener('change', apply)
    document.removeEventListener('click', onAnchorClick)
    stop()
  }
}

export function useLenis() {
  return {
    lenis: computed(() => instance.value),
    scrollTo,
    stop: () => instance.value?.stop(),
    start: () => instance.value?.start(),
  }
}
