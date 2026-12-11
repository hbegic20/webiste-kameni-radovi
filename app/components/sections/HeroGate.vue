<script setup lang="ts">
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type StoneCanvas from '~/components/stone/StoneCanvas.vue'
import type { StoneMotion, StoneRenderer } from '~/utils/stoneRenderer'
import { inOut } from '~/utils/easing'
import { lerp, segment } from '~/utils/progress'
import { PHONE_DISPLAY, PHONE_HREF } from '~/utils/contact'
import { MOTION_QUERIES } from '~/composables/useMotionPrefs'

interface Geometry {
  vw: number
  vh: number
  size: number
  fx: number
  fy: number
  radius: number
  ax: number
  ay: number
  zoom: number
}

const DESIGN_SIZE = 820
const ARCH_CENTRE = [351, 500] as const
const ARCH = { left: 206, right: 495, spring: 381, bottom: 660, rx: 141, ry: 70 } as const
const REVEAL_BASE = 0.75
const ARCH_IMAGE_ASPECT = 780 / 586
const ARCH_IMAGE_FOCUS_Y = 0.6
const INTRO_STONES = 110
const INTRO_DELAY = 0.4
const INTRO_DURATION = 2.6
const DESKTOP_ZOOM = 5.6
const MOBILE_ZOOM = 6
const MOBILE_PIN = 1700
const FINAL_FOCUS_P = 0.64

const { t } = useI18n()
const { scrollTo } = useLenis()
const img = useImage()

const imageSrc = img('/images/kapija.jpg', { format: 'webp', quality: 90 })
const archSrc = img('/images/hero-kroz-luk-ograda.jpg', { format: 'webp', quality: 90 })

const root = ref<HTMLElement | null>(null)
const pin = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const photo = ref<HTMLElement | null>(null)
const arch = ref<HTMLElement | null>(null)
const archImage = ref<HTMLImageElement | null>(null)
const archFull = ref<HTMLImageElement | null>(null)
const sweep = ref<HTMLElement | null>(null)
const text = ref<HTMLElement | null>(null)
const intro = ref<HTMLElement | null>(null)
const final = ref<HTMLElement | null>(null)
const caption = ref<HTMLElement | null>(null)
const scrim = ref<HTMLElement | null>(null)
const scrollHint = ref<HTMLElement | null>(null)
const stones = ref<InstanceType<typeof StoneCanvas> | null>(null)

const placed = ref(0)
const archReady = ref(false)
const introDone = ref(false)
const total = ref(165)
const isMobile = ref(false)

const stoneMotion = computed<StoneMotion>(() => ({
  span: 0.44,
  dur: 0.06,
  drop: isMobile.value ? [228, 420] : [380, 700],
  dx: 40,
  introCount: INTRO_STONES,
  introScroll: 0.03,
  reveal: [0.5, 0.58],
  revealBase: REVEAL_BASE,
}))

let progress = 0
let onFrame: ((p: number) => void) | null = null

const introBuild = { value: 0 }
let introTween: gsap.core.Tween | null = null
let introAllowed = false
let stonesReady = false

function drawStones(p: number) {
  stones.value?.render(p, introBuild.value)
  placed.value = stones.value?.placedCount(p, introBuild.value) ?? 0
}

function startIntro() {
  if (!introAllowed || !stonesReady || introTween || introBuild.value >= 1) return
  introTween = gsap.to(introBuild, {
    value: 1,
    duration: INTRO_DURATION,
    delay: INTRO_DELAY,
    ease: 'none',
    onUpdate: () => drawStones(progress),
    onComplete: () => {
      introDone.value = true
    },
  })
}

function onStonesReady(renderer: StoneRenderer) {
  stonesReady = true
  total.value = renderer.placedCount(Number.POSITIVE_INFINITY)
  if (onFrame) onFrame(progress)
  else drawStones(progress)
  startIntro()
  ScrollTrigger.refresh()
}

function archPath(f: number): string {
  const n = (v: number) => +(v * f).toFixed(2)
  return `M${n(206)} ${n(660)} L${n(206)} ${n(381)} A${n(141)} ${n(70)} 0 0 1 ${n(495)} ${n(381)} L${n(495)} ${n(660)} Z`
}

function archCovers(scale: number, vw: number, vh: number): boolean {
  const halfW = vw / 2 / scale
  const halfH = vh / 2 / scale
  const [cx, cy] = ARCH_CENTRE
  if (cx - ARCH.left < halfW || ARCH.right - cx < halfW) return false
  if (ARCH.bottom - cy < halfH) return false
  const rx = Math.max(ARCH.rx, (ARCH.right - ARCH.left) / 2)
  const ry = ARCH.ry * (rx / ARCH.rx)
  const archMid = (ARCH.left + ARCH.right) / 2
  const dx = Math.min(1, (Math.max(Math.abs(cx - halfW - archMid), Math.abs(cx + halfW - archMid))) / rx)
  const top = ARCH.spring - ry * Math.sqrt(1 - dx * dx)
  return cy - top >= halfH
}

function coverZoom(base: number, f: number, vw: number, vh: number): number {
  let zoom = base
  while (!archCovers(f * zoom, vw, vh) && zoom < base * 4) zoom *= 1.02
  return zoom === base ? base : zoom * 1.01
}

function measure(baseZoom: number): Geometry {
  const pinEl = pin.value!
  const photoEl = photo.value!
  const size = photoEl.offsetWidth
  const f = size / DESIGN_SIZE
  arch.value!.style.clipPath = `path('${archPath(f)}')`
  const vw = pinEl.clientWidth
  const vh = pinEl.clientHeight
  return {
    vw,
    vh,
    size,
    fx: photoEl.offsetLeft,
    fy: photoEl.offsetTop,
    radius: Number.parseFloat(getComputedStyle(pinEl).getPropertyValue('--r')) || 0,
    ax: ARCH_CENTRE[0] * f,
    ay: ARCH_CENTRE[1] * f,
    zoom: coverZoom(baseZoom, f, vw, vh),
  }
}

function apply(g: Geometry, p: number) {
  drawStones(p)

  const sweepT = segment(p, 0.5, 0.64)
  sweep.value!.style.opacity = sweepT > 0 && sweepT < 1 ? '1' : '0'
  sweep.value!.style.setProperty('--sweep-x', `${lerp(-100, 100, sweepT)}%`)

  const introOut = segment(p, 0.5, 0.58)
  const finalIn = segment(p, 0.55, 0.64)
  intro.value!.style.opacity = String(1 - introOut)
  intro.value!.style.transform = `translateY(${-24 * introOut}px)`
  final.value!.style.opacity = String(finalIn)
  final.value!.style.transform = `translateY(${24 * (1 - finalIn)}px)`
  const textOut = segment(p, 0.64, 0.7)
  final.value!.style.pointerEvents = finalIn > 0.5 && textOut < 0.5 ? 'auto' : 'none'

  text.value!.style.opacity = String(1 - textOut)
  text.value!.style.pointerEvents = textOut < 0.5 ? '' : 'none'

  const z = inOut(segment(p, 0.66, 0.92))
  const k = 1 - z
  const right = g.vw - g.fx - g.size
  const bottom = g.vh - g.fy - g.size
  stage.value!.style.clipPath = `inset(${g.fy * k}px ${right * k}px ${bottom * k}px ${g.fx * k}px round ${g.radius * k}px)`

  const scale = g.zoom ** z
  const cx = lerp(g.fx + g.ax, g.vw / 2, z)
  const cy = lerp(g.fy + g.ay, g.vh / 2, z)
  photo.value!.style.transform = `translate(${cx - g.ax * scale - g.fx}px, ${cy - g.ay * scale - g.fy}px) scale(${scale})`

  if (p > 0.3 && !archReady.value) archReady.value = true
  arch.value!.style.opacity = String(segment(p, 0.68, 0.8))
  if (p >= 0.6) fitArchImage(g, scale, cx, cy)
  archFull.value!.style.opacity = String(segment(p, 0.9, 0.93))

  const cap = segment(p, 0.9, 1)
  caption.value!.style.opacity = String(cap)
  caption.value!.style.transform = `translateY(${24 * (1 - cap)}px)`
  caption.value!.style.pointerEvents = cap > 0.5 ? 'auto' : 'none'
  scrim.value!.style.opacity = String(cap)
  scrollHint.value!.style.opacity = String(1 - segment(p, 0.005, 0.04))
}

function fitArchImage(g: Geometry, scale: number, cx: number, cy: number) {
  const f = g.size / DESIGN_SIZE
  const left = Math.max(ARCH.left * f, g.ax - cx / scale)
  const right = Math.min(ARCH.right * f, g.ax + (g.vw - cx) / scale)
  const top = Math.max((ARCH.spring - ARCH.ry * 1.03) * f, g.ay - cy / scale)
  const bottom = Math.min(ARCH.bottom * f, g.ay + (g.vh - cy) / scale)
  const w = right - left
  const h = bottom - top
  if (w <= 0 || h <= 0) return
  const boxW = w / h > ARCH_IMAGE_ASPECT ? w : h * ARCH_IMAGE_ASPECT
  const boxH = boxW / ARCH_IMAGE_ASPECT
  const el = archImage.value!
  el.style.left = `${left - (boxW - w) / 2}px`
  el.style.top = `${top - (boxH - h) * ARCH_IMAGE_FOCUS_Y}px`
  el.style.width = `${boxW}px`
  el.style.height = `${boxH}px`
}

function clearStyles() {
  for (const el of [stage, photo, arch, archImage, archFull, sweep, text, intro, final, caption, scrim, scrollHint]) {
    el.value?.removeAttribute('style')
  }
}

onMounted(() => {
  const prepareArch = () => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500))
    idle(() => {
      archReady.value = true
    }, { timeout: 4000 })
  }
  if (document.readyState === 'complete') prepareArch()
  else window.addEventListener('load', prepareArch, { once: true })
})

useGsap(root, (mm) => {
  mm.add(MOTION_QUERIES, (context) => {
    const { desktop, mobile } = (context.conditions ?? {}) as Record<keyof typeof MOTION_QUERIES, boolean>

    if (!desktop && !mobile) {
      onFrame = null
      progress = 1
      drawStones(1)
      return
    }

    isMobile.value = mobile
    introAllowed = true
    startIntro()
    const zoom = mobile ? MOBILE_ZOOM : DESKTOP_ZOOM
    let geometry = measure(zoom)
    const state = { p: 0 }

    const update = (p: number) => {
      progress = p
      apply(geometry, p)
    }
    onFrame = update

    const tween = gsap.to(state, {
      p: 1,
      ease: 'none',
      onUpdate: () => update(state.p),
      scrollTrigger: {
        trigger: pin.value,
        start: 'top top',
        end: () => `+=${mobile ? MOBILE_PIN : 4 * window.innerHeight}`,
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: () => {
          geometry = measure(zoom)
          update(state.p)
        },
      },
    })

    const scrollToProgress = (target: number) => {
      const st = tween.scrollTrigger
      if (!st) return
      scrollTo(st.start + (st.end - st.start) * target, { immediate: true })
    }
    const onFinalFocus = () => {
      if (progress < 0.6 || progress > 0.66) scrollToProgress(FINAL_FOCUS_P)
    }
    const onCaptionFocus = () => {
      if (progress < 0.95) scrollToProgress(1)
    }
    final.value?.addEventListener('focusin', onFinalFocus)
    caption.value?.addEventListener('focusin', onCaptionFocus)

    update(0)

    return () => {
      introAllowed = false
      introTween?.kill()
      introTween = null
      onFrame = null
      final.value?.removeEventListener('focusin', onFinalFocus)
      caption.value?.removeEventListener('focusin', onCaptionFocus)
      clearStyles()
    }
  })
})
</script>

<template>
  <section
    id="pocetna"
    ref="root"
    class="hero"
    :class="{ 'arch-ready': archReady, 'intro-done': introDone }"
    aria-labelledby="hero-title"
  >
    <div
      ref="pin"
      class="hero-pin"
    >
      <div
        ref="scrollHint"
        class="hero-scroll"
        aria-hidden="true"
      >
        {{ t('hero.scroll') }}
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </div>
      <div
        ref="text"
        class="hero-text"
      >
        <p class="hero-eyebrow">
          {{ t('hero.eyebrow') }}
        </p>
        <div class="hero-swap">
          <div
            ref="intro"
            class="hero-intro"
          >
            <p class="hero-intro-title">
              {{ t('hero.intro') }}
            </p>
            <p class="hero-lead">
              {{ t('hero.introSub') }}
            </p>
            <p
              class="hero-counter"
              aria-hidden="true"
            >
              {{ t('hero.counter') }}
              <span class="hero-counter-value">{{ placed }}</span>
              / {{ total }}
            </p>
          </div>
          <div
            ref="final"
            class="hero-final"
          >
            <h1
              id="hero-title"
              class="hero-title"
            >
              {{ t('hero.title') }}
            </h1>
            <p class="hero-lead">
              {{ t('hero.text') }}
            </p>
            <div class="hero-actions">
              <a
                class="btn btn--primary"
                :href="PHONE_HREF"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                {{ t('hero.call') }} {{ PHONE_DISPLAY }}
              </a>
              <a
                class="btn btn--secondary"
                href="#radovi"
              >{{ t('hero.seeWork') }}</a>
            </div>
          </div>
        </div>
      </div>

      <div
        ref="stage"
        class="hero-stage"
      >
        <div
          ref="photo"
          class="hero-photo"
        >
          <StoneCanvas
            ref="stones"
            class="hero-canvas"
            dataset="/data/stones-kapija.json"
            :image="imageSrc"
            :label="t('hero.canvasLabel')"
            :motion="stoneMotion"
            fit="cover"
            eager
            @ready="onStonesReady"
          />
          <div
            ref="sweep"
            class="hero-sweep"
            aria-hidden="true"
          />
          <div
            ref="arch"
            class="hero-arch"
          >
            <img
              ref="archImage"
              :src="archSrc"
              :alt="t('hero.archAlt')"
              width="780"
              height="586"
              loading="lazy"
              decoding="async"
            >
          </div>
        </div>
        <img
          ref="archFull"
          class="hero-arch-full"
          :src="archSrc"
          alt=""
          width="780"
          height="586"
          loading="lazy"
          decoding="async"
        >
        <div
          ref="scrim"
          class="hero-scrim"
          aria-hidden="true"
        />
        <div
          ref="caption"
          class="hero-caption"
        >
          <p class="hero-eyebrow">
            {{ t('hero.archEyebrow') }}
          </p>
          <h2 class="hero-caption-title">
            {{ t('hero.archTitle') }}
          </h2>
          <a
            class="btn btn--primary"
            href="#radovi"
          >{{ t('hero.archCta') }}</a>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  background: var(--c-bg);
}

.hero-pin {
  --text-w: clamp(280px, 31cqw, 440px);
  --s: min(820px, 100cqh - 80px, 100cqw - var(--text-w) - 180px);
  --fx: calc(100cqw - 60px - var(--s));
  --fy: calc(50cqh - var(--s) / 2);
  --r: var(--r-lg);

  position: relative;
  height: 100vh;
  height: 100svh;
  overflow: hidden;
  container-type: size;
}

.hero-stage {
  position: absolute;
  inset: 0;
  background: var(--c-bg-deep);
  clip-path: inset(var(--fy) 60px var(--fy) var(--fx) round var(--r));
}

.hero-photo {
  position: absolute;
  left: var(--fx);
  top: var(--fy);
  width: var(--s);
  height: var(--s);
  transform-origin: 0 0;
}

.hero-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.hero-sweep {
  --sweep-x: -100%;

  position: absolute;
  inset: 0;
  overflow: hidden;
  opacity: 0;
  mix-blend-mode: soft-light;
  pointer-events: none;
}

.hero-sweep::before {
  content: '';
  position: absolute;
  inset: -25% 0;
  background: linear-gradient(
    115deg,
    transparent 25%,
    color-mix(in srgb, var(--c-flame) 85%, transparent) 50%,
    transparent 75%
  );
  transform: translateX(var(--sweep-x));
}

.hero-arch {
  position: absolute;
  inset: 0;
  opacity: 0;
  pointer-events: none;
}

.hero-arch img,
.hero-arch-full {
  display: none;
}

.arch-ready .hero-arch img,
.arch-ready .hero-arch-full {
  display: block;
}

.hero-arch img {
  position: absolute;
  left: 25.122%;
  top: 36.585%;
  width: 35.244%;
  height: 43.902%;
  object-fit: cover;
  object-position: 50% 60%;
}

.hero-arch-full {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 60%;
  opacity: 0;
  pointer-events: none;
}

.hero-scrim {
  position: absolute;
  inset: 0;
  opacity: 0;
  background: linear-gradient(
    to top,
    color-mix(in srgb, var(--c-bg-deep) 88%, transparent),
    transparent 55%
  );
  pointer-events: none;
}

.hero-caption {
  position: absolute;
  left: 60px;
  bottom: 60px;
  max-width: 560px;
  opacity: 0;
  pointer-events: none;
}

.hero-caption-title {
  margin: 12px 0 28px;
  font-size: clamp(44px, 5cqw, 72px);
  color: var(--c-text);
}

.hero-text {
  position: absolute;
  z-index: 1;
  left: 60px;
  top: 50%;
  translate: 0 -50%;
  width: var(--text-w);
}

.hero-eyebrow {
  font-family: var(--f-mono);
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--c-muted);
}

.hero-swap {
  display: grid;
  margin-top: 28px;
}

.hero-intro,
.hero-final {
  grid-area: 1 / 1;
}

.hero-final {
  opacity: 0;
  pointer-events: none;
}

.hero-intro-title,
.hero-title {
  font-family: var(--f-display);
  font-weight: 400;
  line-height: 0.95;
  text-transform: uppercase;
  color: var(--c-text);
}

.hero-intro-title {
  font-size: clamp(56px, 6.6cqw, 96px);
}

.hero-title {
  font-size: clamp(44px, 4.7cqw, 68px);
}

.hero-lead {
  margin-top: 20px;
  max-width: 400px;
  font-size: 18px;
  line-height: 1.55;
  color: var(--c-text-2);
}

.hero-counter {
  margin-top: 36px;
  font-family: var(--f-mono);
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--c-faint);
  font-variant-numeric: tabular-nums;
}

.hero-counter-value {
  color: var(--c-fire);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 32px;
}

.hero-scroll {
  position: absolute;
  z-index: 2;
  left: 60px;
  bottom: 40px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--f-mono);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--c-muted);
  pointer-events: none;
  visibility: hidden;
}

.intro-done .hero-scroll {
  visibility: visible;
  animation: hero-scroll-in 0.6s ease-out;
}

@keyframes hero-scroll-in {
  from {
    opacity: 0;
  }
}

.hero-scroll svg {
  color: var(--c-fire);
  animation: hero-scroll-bounce 1.6s ease-in-out infinite;
}

@keyframes hero-scroll-bounce {
  0%,
  100% {
    transform: translateY(-2px);
  }

  50% {
    transform: translateY(4px);
  }
}

@media (max-width: 767px) {
  .hero-pin {
    --s: 100cqw;
    --fx: 0px;
    --fy: 56px;
    --r: 0px;
  }

  .hero-stage {
    clip-path: inset(56px 0 calc(100cqh - 56px - 100cqw) 0);
  }

  .hero-text {
    left: 16px;
    right: 16px;
    top: calc(56px + 100cqw + 20px);
    translate: none;
    width: auto;
  }

  .hero-swap {
    margin-top: 12px;
  }

  .hero-eyebrow {
    font-size: 11px;
  }

  .hero-intro-title {
    font-size: 44px;
  }

  .hero-title {
    font-size: 34px;
  }

  .hero-lead {
    margin-top: 12px;
    font-size: 15px;
    line-height: 1.5;
  }

  .hero-counter {
    margin-top: 16px;
    font-size: 12px;
  }

  .hero-actions {
    gap: 10px;
    margin-top: 16px;
  }

  .hero-actions .btn {
    min-height: 48px;
    padding: 0 20px;
    font-size: 15px;
  }

  .hero-caption {
    left: 16px;
    right: 16px;
    bottom: 106px;
  }

  .hero-scroll {
    left: 50%;
    bottom: 106px;
    translate: -50% 0;
  }

  .hero-caption-title {
    margin: 10px 0 20px;
    font-size: 40px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-pin {
    --s: min(820px, 100cqw - var(--text-w) - 60px);

    display: flex;
    align-items: center;
    gap: 60px;
    height: auto;
    padding: 120px 60px 80px;
    container-type: inline-size;
  }

  .hero-stage {
    position: relative;
    inset: auto;
    order: 2;
    flex: 0 0 var(--s);
    height: var(--s);
    border-radius: var(--r);
    overflow: hidden;
    clip-path: none;
  }

  .hero-photo {
    left: 0;
    top: 0;
  }

  .hero-text {
    position: static;
    flex: none;
    translate: none;
  }

  .hero-swap {
    display: flex;
    flex-direction: column;
    gap: 40px;
  }

  .hero-final,
  .hero-caption,
  .hero-scrim {
    opacity: 1;
    pointer-events: auto;
  }

  .hero-counter,
  .hero-sweep,
  .hero-arch,
  .hero-arch-full,
  .hero-scroll {
    display: none;
  }

  .hero-caption {
    left: 32px;
    right: 32px;
    bottom: 32px;
  }
}

@media (prefers-reduced-motion: reduce) and (max-width: 767px) {
  .hero-pin {
    --s: 100cqw;

    flex-direction: column;
    align-items: stretch;
    gap: 24px;
    padding: 56px 0 110px;
  }

  .hero-stage {
    order: 0;
    border-radius: 0;
  }

  .hero-text {
    padding: 0 16px;
  }

  .hero-caption {
    left: 16px;
    right: 16px;
    bottom: 16px;
  }

  .hero-caption-title {
    font-size: 34px;
  }
}
</style>
