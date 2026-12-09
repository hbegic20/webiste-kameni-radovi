<script setup lang="ts">
import { gsap } from 'gsap'
import type StoneCanvas from '~/components/stone/StoneCanvas.vue'
import type { StoneCrop, StoneMotion, StoneRenderer } from '~/utils/stoneRenderer'
import { clamp01, segment } from '~/utils/progress'
import { MOTION_QUERIES } from '~/composables/useMotionPrefs'

type PhaseState = 'pending' | 'active' | 'done'

const MOBILE_QUERY = '(max-width: 767px)'
const MOBILE_CROP: StoneCrop = [280 / 2048, 60 / 1536, 1500 / 2048, 1460 / 1536]
const DESKTOP_VIEWBOX = '0 0 2048 1536'
const MOBILE_VIEWBOX = '280 60 1500 1460'
const BUILD_END = 0.58
const FIRE_START = 0.66
const FIRE_END = 0.76
const DESKTOP_PIN = 3
const MOBILE_PIN = 1600
const FINAL_FOCUS_P = 0.88

const FLAMES = [
  { x: 1080, w: 120, h: 215, tone: 'fire' },
  { x: 1232, w: 116, h: 195, tone: 'fire' },
  { x: 1152, w: 108, h: 172, tone: 'ember' },
  { x: 1158, w: 62, h: 104, tone: 'flame' },
] as const

const FLOOR_Y = 998
const CHIMNEY = { x: 1000, y: 80 }
const EMBERS = [
  { dx: -18, r: 7, tone: 'ember' },
  { dx: 12, r: 5, tone: 'flame' },
  { dx: 30, r: 6, tone: 'fire' },
] as const

function flamePath(w: number, h: number): string {
  return `M0 0 C${-w * 0.62} 0 ${-w * 0.56} ${-h * 0.52} 0 ${-h} C${w * 0.56} ${-h * 0.52} ${w * 0.62} 0 0 0Z`
}

const { t, tm, rt } = useI18n()
const { scrollTo } = useLenis()
const img = useImage()

const desktopImage = img('/images/rostilj.jpg', { width: 1920, format: 'webp', quality: 90 })
const mobileImage = img('/images/rostilj.jpg', { width: 1024, format: 'webp', quality: 90 })
const emptyDesktop = img('/images/rostilj-empty.jpg', { width: 1920, format: 'webp', quality: 90 })
const emptyMobile = img('/images/rostilj-empty.jpg', { width: 1024, format: 'webp', quality: 90 })

const isMobile = ref(false)
const placed = ref(0)
const total = ref(450)
const doneAt = ref<number[]>([])
const progress = ref(0)

const phases = computed(() => (tm('work.phases') as unknown[]).map(m => rt(m as Parameters<typeof rt>[0])))

const phaseStates = computed<PhaseState[]>(() => {
  const p = progress.value
  const ends = [...doneAt.value]
  if (ends.length === 0) return phases.value.map(() => 'pending')
  ends.push(FIRE_END)
  let activeAssigned = false
  return phases.value.map((_, i) => {
    if (p >= (ends[i] ?? 1)) return 'done'
    if (!activeAssigned) {
      activeAssigned = true
      return 'active'
    }
    return 'pending'
  })
})

const activePhase = computed(() => {
  const index = phaseStates.value.findIndex(s => s !== 'done')
  return phases.value[index === -1 ? phases.value.length - 1 : index] ?? ''
})

const stoneMotion = computed<StoneMotion>(() => ({
  span: BUILD_END - 0.06,
  dur: 0.06,
  drop: isMobile.value ? [156, 312] : [260, 520],
  reveal: [BUILD_END, FIRE_START],
  revealBase: 0.4,
}))

const root = ref<HTMLElement | null>(null)
const pin = ref<HTMLElement | null>(null)
const intro = ref<HTMLElement | null>(null)
const final = ref<HTMLElement | null>(null)
const fire = ref<SVGGElement | null>(null)
const glow = ref<SVGSVGElement | null>(null)
const hudFill = ref<HTMLElement | null>(null)
const flameEls: SVGGElement[] = []
const flickerEls: SVGGElement[] = []
const emberEls: SVGCircleElement[] = []
const stones = ref<InstanceType<typeof StoneCanvas> | null>(null)

function collect<T extends Element>(list: T[], i: number) {
  return (el: unknown) => {
    if (el instanceof Element) list[i] = el as T
  }
}

let current = 0
let onFrame: ((p: number) => void) | null = null

function drawStones(p: number) {
  stones.value?.render(p)
  placed.value = stones.value?.placedCount(p) ?? 0
  progress.value = p
}

function onStonesReady(renderer: StoneRenderer) {
  total.value = renderer.placedCount(Number.POSITIVE_INFINITY)
  doneAt.value = renderer.bandDone()
  if (onFrame) onFrame(current)
  else drawStones(current)
}

function setFire(level: number) {
  flameEls.forEach((el, i) => {
    const local = clamp01(level * 1.6 - i * 0.2)
    el.style.opacity = String(local)
    el.style.transform = `scale(${0.4 + 0.6 * local})`
  })
  if (glow.value) glow.value.style.opacity = String(level)
}

function apply(p: number) {
  drawStones(p)
  setFire(segment(p, FIRE_START, FIRE_END))
  if (hudFill.value) hudFill.value.style.transform = `scaleX(${clamp01(p / FIRE_END)})`

  const introOut = segment(p, 0.74, 0.8)
  const finalIn = segment(p, 0.78, 0.86)
  if (intro.value) {
    intro.value.style.opacity = String(1 - introOut)
    intro.value.style.transform = `translateY(${-20 * introOut}px)`
  }
  if (final.value) {
    final.value.style.opacity = String(finalIn)
    final.value.style.transform = `translateY(${20 * (1 - finalIn)}px)`
    final.value.style.pointerEvents = finalIn > 0.5 ? 'auto' : 'none'
  }
}

function clearStyles() {
  for (const el of [intro.value, final.value, glow.value, hudFill.value, ...flameEls, ...emberEls]) {
    el?.removeAttribute('style')
  }
}

function buildFireLoop(): gsap.core.Timeline {
  const loop = gsap.timeline({ paused: true })
  flickerEls.forEach((el) => {
    loop.to(el, {
      scaleY: 'random(0.92, 1.09)',
      scaleX: 'random(0.96, 1.03)',
      duration: 0.45,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
      repeatRefresh: true,
      svgOrigin: '0 0',
    }, gsap.utils.random(0, 0.4))
  })
  emberEls.forEach((el, i) => {
    loop.fromTo(el, { y: 0, x: 0, opacity: 0 }, {
      keyframes: [
        { opacity: 1, duration: 0.3 },
        { opacity: 0, duration: 1.5 },
      ],
      y: -240,
      x: `random(-40, 40)`,
      duration: 1.8,
      ease: 'power1.out',
      repeat: -1,
      repeatRefresh: true,
      repeatDelay: gsap.utils.random(0.2, 0.8),
    }, 0.5 + i * 0.6)
  })
  return loop
}

useGsap(root, (mm) => {
  mm.add(MOTION_QUERIES, (context) => {
    const { desktop, mobile } = (context.conditions ?? {}) as Record<keyof typeof MOTION_QUERIES, boolean>

    if (!desktop && !mobile) {
      isMobile.value = window.matchMedia(MOBILE_QUERY).matches
      onFrame = null
      current = 1
      drawStones(1)
      return
    }

    isMobile.value = mobile
    const state = { p: 0 }
    const loop = buildFireLoop()
    let inView = false

    const update = (p: number) => {
      current = p
      apply(p)
      const burning = inView && p >= FIRE_START
      if (burning && loop.paused()) loop.play()
      else if (!burning && !loop.paused()) loop.pause()
    }
    onFrame = update

    const tween = gsap.to(state, {
      p: 1,
      ease: 'none',
      onUpdate: () => update(state.p),
      scrollTrigger: {
        trigger: pin.value,
        start: 'top top',
        end: () => `+=${mobile ? MOBILE_PIN : DESKTOP_PIN * window.innerHeight}`,
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onToggle: (self) => {
          inView = self.isActive
          update(state.p)
        },
      },
    })

    const onFinalFocus = () => {
      const st = tween.scrollTrigger
      if (!st || (current >= 0.86 && current <= 1)) return
      scrollTo(st.start + (st.end - st.start) * FINAL_FOCUS_P, { immediate: true })
    }
    final.value?.addEventListener('focusin', onFinalFocus)

    update(0)

    return () => {
      onFrame = null
      loop.kill()
      final.value?.removeEventListener('focusin', onFinalFocus)
      clearStyles()
    }
  })
})
</script>

<template>
  <section
    id="radovi"
    ref="root"
    class="work"
    aria-labelledby="work-title"
  >
    <div
      ref="pin"
      class="work-pin"
    >
      <div class="work-text">
        <p class="work-eyebrow">
          {{ t('work.eyebrow') }}
        </p>
        <div class="work-swap">
          <div
            ref="intro"
            class="work-intro"
          >
            <h2
              id="work-title"
              class="work-title"
            >
              {{ t('work.title') }}
            </h2>
            <p class="work-lead">
              {{ t('work.text') }}
            </p>
          </div>
          <div
            ref="final"
            class="work-final"
          >
            <p class="work-title">
              {{ t('work.final') }}
            </p>
            <p class="work-lead">
              {{ t('work.finalText') }}
            </p>
            <a
              class="btn btn--primary work-cta"
              href="#kontakt"
            >{{ t('work.cta') }}</a>
          </div>
        </div>

        <ol class="work-phases">
          <li
            v-for="(phase, i) in phases"
            :key="phase"
            class="work-phase"
            :data-state="phaseStates[i]"
          >
            <span
              class="work-phase-mark"
              aria-hidden="true"
            >
              <svg
                v-if="phaseStates[i] === 'done'"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M3.5 8.5l3 3 6-7" />
              </svg>
            </span>
            {{ phase }}
          </li>
        </ol>

        <p
          class="work-counter"
          aria-hidden="true"
        >
          {{ t('work.counter') }} <span class="work-counter-value">{{ placed }}</span> / {{ total }}
        </p>
      </div>

      <div class="work-frame">
        <StoneCanvas
          ref="stones"
          class="work-canvas"
          :dataset="isMobile ? '/data/stones-rostilj-mobile.json' : '/data/stones-rostilj.json'"
          :image="isMobile ? mobileImage : desktopImage"
          :ghost="isMobile ? emptyMobile : emptyDesktop"
          :crop="isMobile ? MOBILE_CROP : undefined"
          :label="t('work.canvasLabel')"
          :motion="stoneMotion"
          fit="cover"
          @ready="onStonesReady"
        />
        <svg
          ref="glow"
          class="work-glow"
          :viewBox="isMobile ? MOBILE_VIEWBOX : DESKTOP_VIEWBOX"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="work-glow-gradient">
              <stop
                offset="0"
                class="work-glow-stop-core"
              />
              <stop
                offset="0.45"
                class="work-glow-stop-mid"
              />
              <stop
                offset="1"
                class="work-glow-stop-edge"
              />
            </radialGradient>
          </defs>
          <ellipse
            cx="1152"
            cy="930"
            rx="420"
            ry="320"
            fill="url(#work-glow-gradient)"
          />
        </svg>
        <svg
          class="work-fire"
          :viewBox="isMobile ? MOBILE_VIEWBOX : DESKTOP_VIEWBOX"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <g ref="fire">
            <g
              v-for="(flame, i) in FLAMES"
              :key="i"
              :transform="`translate(${flame.x} ${FLOOR_Y})`"
            >
              <g
                :ref="collect(flameEls, i)"
                class="work-flame"
              >
                <g :ref="collect(flickerEls, i)">
                  <path
                    :d="flamePath(flame.w, flame.h)"
                    :class="`work-tone-${flame.tone}`"
                  />
                </g>
              </g>
            </g>
          </g>
          <g :transform="`translate(${CHIMNEY.x} ${CHIMNEY.y})`">
            <circle
              v-for="(ember, i) in EMBERS"
              :key="i"
              :ref="collect(emberEls, i)"
              class="work-ember"
              :class="`work-tone-${ember.tone}`"
              :cx="ember.dx"
              cy="0"
              :r="ember.r"
            />
          </g>
        </svg>
      </div>

      <div
        class="work-hud"
        aria-hidden="true"
      >
        <div class="work-hud-row">
          <span class="work-hud-phase">{{ activePhase }}</span>
          <span class="work-hud-count">{{ t('work.counter') }} <span class="work-counter-value">{{ placed }}</span> / {{ total }}</span>
        </div>
        <span class="work-hud-bar">
          <span
            ref="hudFill"
            class="work-hud-fill"
          />
        </span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.work {
  position: relative;
  background: var(--c-bg);
}

.work-pin {
  --frame-w: min(960px, 100cqw - 480px, (100cqh - 180px) * 4 / 3);

  position: relative;
  height: 100vh;
  height: 100svh;
  overflow: hidden;
  container-type: size;
}

.work-text {
  position: absolute;
  z-index: 1;
  left: 60px;
  top: 50%;
  translate: 0 -50%;
  width: 340px;
}

.work-eyebrow {
  font-family: var(--f-mono);
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--c-muted);
}

.work-swap {
  display: grid;
  margin-top: 20px;
}

.work-intro,
.work-final {
  grid-area: 1 / 1;
}

.work-final {
  opacity: 0;
  pointer-events: none;
}

.work-title {
  font-family: var(--f-display);
  font-size: clamp(40px, 4cqw, 56px);
  font-weight: 400;
  line-height: 0.95;
  text-transform: uppercase;
  color: var(--c-text);
}

.work-lead {
  margin-top: 16px;
  font-size: 17px;
  line-height: 1.55;
  color: var(--c-text-2);
}

.work-cta {
  margin-top: 24px;
}

.work-phases {
  display: grid;
  gap: 4px;
  margin-top: 36px;
}

.work-phase {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 32px;
  font-size: 15px;
  font-weight: 500;
  color: var(--c-dim);
  transition: color 0.3s;
}

.work-phase-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  flex: none;
  border: 1.5px solid var(--c-border-3);
  border-radius: var(--r-pill);
  transition: background-color 0.3s, border-color 0.3s;
}

.work-phase-mark svg {
  width: 12px;
  height: 12px;
}

.work-phase[data-state='active'] {
  color: var(--c-text);
}

.work-phase[data-state='active'] .work-phase-mark {
  border-color: var(--c-fire);
  background: color-mix(in srgb, var(--c-fire) 25%, transparent);
}

.work-phase[data-state='done'] {
  color: var(--c-text-2);
}

.work-phase[data-state='done'] .work-phase-mark {
  border-color: var(--c-fire);
  background: var(--c-fire);
  color: var(--c-bg);
}

.work-counter {
  margin-top: 24px;
  font-family: var(--f-mono);
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--c-faint);
  font-variant-numeric: tabular-nums;
}

.work-counter-value {
  color: var(--c-fire);
}

.work-frame {
  position: absolute;
  right: 40px;
  top: 50%;
  translate: 0 -50%;
  width: var(--frame-w);
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-radius: var(--r-lg);
  background: var(--c-bg-deep);
}

.work-canvas,
.work-glow,
.work-fire {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.work-glow {
  opacity: 0;
  mix-blend-mode: screen;
  pointer-events: none;
}

.work-fire {
  pointer-events: none;
}

.work-flame {
  opacity: 0;
  transform-box: fill-box;
  transform-origin: 50% 100%;
}

.work-glow-stop-core {
  stop-color: var(--c-ember);
  stop-opacity: 0.75;
}

.work-glow-stop-mid {
  stop-color: var(--c-fire);
  stop-opacity: 0.3;
}

.work-glow-stop-edge {
  stop-color: var(--c-fire);
  stop-opacity: 0;
}

.work-ember {
  opacity: 0;
}

.work-tone-fire {
  fill: var(--c-fire);
}

.work-tone-ember {
  fill: var(--c-ember);
}

.work-tone-flame {
  fill: var(--c-flame);
}

.work-hud {
  display: none;
}

@media (max-width: 1079px) {
  .work-pin {
    --frame-w: min(960px, 100cqw - 400px, (100cqh - 180px) * 4 / 3);
  }

  .work-text {
    left: 40px;
    width: 300px;
  }

  .work-phases {
    margin-top: 24px;
  }
}

@media (max-width: 767px) {
  .work-pin {
    --frame-w: 100%;

    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: calc(var(--nav-h) + 20px) 16px 106px;
  }

  .work-text {
    position: static;
    width: auto;
    translate: none;
  }

  .work-eyebrow {
    font-size: 11px;
  }

  .work-swap {
    margin-top: 10px;
  }

  .work-title {
    font-size: 34px;
  }

  .work-lead {
    margin-top: 10px;
    font-size: 15px;
    line-height: 1.5;
  }

  .work-cta {
    min-height: 48px;
    margin-top: 14px;
    font-size: 15px;
  }

  .work-phases,
  .work-counter {
    display: none;
  }

  .work-frame {
    position: relative;
    right: auto;
    top: auto;
    translate: none;
    width: var(--frame-w);
    aspect-ratio: 1500 / 1460;
    flex: none;
    border-radius: var(--r-md);
  }

  .work-hud {
    display: grid;
    gap: 10px;
  }

  .work-hud-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }

  .work-hud-phase {
    font-family: var(--f-display);
    font-size: 22px;
    line-height: 1;
    text-transform: uppercase;
    color: var(--c-text);
  }

  .work-hud-count {
    font-family: var(--f-mono);
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--c-faint);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .work-hud-bar {
    display: block;
    height: 4px;
    overflow: hidden;
    border-radius: var(--r-pill);
    background: var(--c-border-2);
  }

  .work-hud-fill {
    display: block;
    width: 100%;
    height: 100%;
    background: var(--c-fire);
    transform: scaleX(0);
    transform-origin: 0 50%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .work-pin {
    --frame-w: min(960px, 100cqw - 460px);

    display: flex;
    align-items: center;
    gap: 60px;
    height: auto;
    padding: 120px 40px 80px 60px;
    container-type: inline-size;
  }

  .work-text {
    position: static;
    flex: none;
    translate: none;
  }

  .work-swap {
    display: flex;
    flex-direction: column;
    gap: 32px;
  }

  .work-final {
    opacity: 1;
    pointer-events: auto;
  }

  .work-frame {
    position: relative;
    right: auto;
    top: auto;
    translate: none;
    flex: none;
  }

  .work-glow,
  .work-flame {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) and (max-width: 767px) {
  .work-pin {
    --frame-w: 100%;

    flex-direction: column;
    align-items: stretch;
    gap: 20px;
    padding: calc(var(--nav-h) + 20px) 16px 40px;
  }

  .work-hud {
    display: none;
  }
}
</style>
