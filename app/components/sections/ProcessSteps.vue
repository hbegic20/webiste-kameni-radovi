<script setup lang="ts">
import { gsap } from 'gsap'
import type StoneCanvas from '~/components/stone/StoneCanvas.vue'
import type { StoneMotion, StoneRenderer } from '~/utils/stoneRenderer'
import { segment } from '~/utils/progress'
import { MOTION_QUERIES } from '~/composables/useMotionPrefs'

const MARKER_Y = [790, 641, 485, 333] as const
const CARD_Y = [770, 630, 485, 335] as const
const FRAME_W = 461
const FRAME_H = 820
const LINK_W = 67
const DESKTOP_PIN = 3
const MOBILE_PIN = 1600
const CTA_FOCUS_P = 0.92
const STEPS = MARKER_Y.length

const { t } = useI18n()
const { scrollTo } = useLenis()
const img = useImage()

const imageSrc = img('/images/stepenice.jpg', { format: 'webp', quality: 90 })
const emptySrc = img('/images/stepenice-empty.jpg', { format: 'webp', quality: 90 })

const steps = computed(() => MARKER_Y.map((markerY, i) => ({
  key: i + 1,
  number: String(i + 1).padStart(2, '0'),
  title: t(`process.${i + 1}.title`),
  text: t(`process.${i + 1}.text`),
  link: `M0 ${markerY} L${LINK_W} ${CARD_Y[i]}`,
  markerY,
  cardY: CARD_Y[i],
})))

const isMobile = ref(false)
const placed = ref(0)
const total = ref(266)
const doneCount = ref(0)

const currentStep = computed(() => steps.value[Math.max(0, doneCount.value - 1)])

const stoneMotion = computed<StoneMotion>(() => ({
  span: 0.62,
  dur: 0.06,
  drop: isMobile.value ? [156, 312] : [260, 520],
  reveal: [0.68, 0.76],
  revealBase: 0.4,
}))

const root = ref<HTMLElement | null>(null)
const pin = ref<HTMLElement | null>(null)
const sweep = ref<HTMLElement | null>(null)
const cta = ref<HTMLElement | null>(null)
const stones = ref<InstanceType<typeof StoneCanvas> | null>(null)
const markerEls: HTMLElement[] = []
const linkEls: SVGPathElement[] = []
const cardEls: HTMLElement[] = []

function collect<T extends Element>(list: T[], i: number) {
  return (el: unknown) => {
    if (el instanceof Element) list[i] = el as T
  }
}

let bandEnds: number[] = []
let current = 0
let onFrame: ((p: number) => void) | null = null
let resizeObserver: ResizeObserver | undefined

function measure() {
  const el = pin.value
  if (!el || !root.value) return
  const fit = Math.min(1, (el.clientHeight - 80) / FRAME_H, (el.clientWidth - 820) / (FRAME_W + LINK_W))
  root.value.style.setProperty('--f', Math.max(0.55, fit).toFixed(4))
}

function countDone(p: number): number {
  if (bandEnds.length === 0) return 0
  return bandEnds.filter(end => p >= end).length
}

function drawStones(p: number) {
  stones.value?.render(p)
  placed.value = stones.value?.placedCount(p) ?? 0
}

function onStonesReady(renderer: StoneRenderer) {
  total.value = renderer.placedCount(Number.POSITIVE_INFINITY)
  bandEnds = renderer.bandDone().slice(0, STEPS)
  if (onFrame) {
    onFrame(current)
  }
  else {
    drawStones(current)
    doneCount.value = countDone(current)
  }
}

function clearStyles() {
  for (const el of [sweep.value, cta.value]) el?.removeAttribute('style')
}

onMounted(() => {
  measure()
  if (pin.value) {
    resizeObserver = new ResizeObserver(measure)
    resizeObserver.observe(pin.value)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})

useGsap(root, (mm) => {
  mm.add(MOTION_QUERIES, (context) => {
    const { desktop, mobile } = (context.conditions ?? {}) as Record<keyof typeof MOTION_QUERIES, boolean>

    if (!desktop && !mobile) {
      isMobile.value = window.matchMedia('(max-width: 767px)').matches
      onFrame = null
      current = 1
      drawStones(1)
      doneCount.value = countDone(1)
      return
    }

    isMobile.value = mobile
    const reveals = steps.value.map((_, i) => gsap.timeline({ paused: true })
      .fromTo(markerEls[i]!, { scale: 0 }, { scale: 1, duration: 0.45, ease: 'back.out(1.7)' })
      .fromTo(linkEls[i]!, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.35, ease: 'power2.out' }, '-=0.2')
      .fromTo(cardEls[i]!, { x: 30, opacity: 0 }, { x: 0, opacity: 1, duration: 0.45, ease: 'power2.out' }, '-=0.2'))
    const shown = steps.value.map(() => false)
    const state = { p: 0 }

    const update = (p: number) => {
      current = p
      drawStones(p)
      const done = countDone(p)
      doneCount.value = done
      reveals.forEach((tl, i) => {
        const visible = i < done
        if (visible === shown[i]) return
        shown[i] = visible
        if (visible) tl.play()
        else tl.reverse()
      })

      const sweepT = segment(p, 0.74, 0.88)
      if (sweep.value) {
        sweep.value.style.opacity = sweepT > 0 && sweepT < 1 ? '1' : '0'
        sweep.value.style.setProperty('--sweep-x', `${-100 + 200 * sweepT}%`)
      }
      const ctaIn = segment(p, 0.8, 0.9)
      if (cta.value) {
        cta.value.style.opacity = String(ctaIn)
        cta.value.style.transform = `translateY(${16 * (1 - ctaIn)}px)`
        cta.value.style.pointerEvents = ctaIn > 0.5 ? 'auto' : 'none'
      }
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
      },
    })

    const onCtaFocus = () => {
      const st = tween.scrollTrigger
      if (!st || current >= 0.9) return
      scrollTo(st.start + (st.end - st.start) * CTA_FOCUS_P, { immediate: true })
    }
    cta.value?.addEventListener('focusin', onCtaFocus)

    update(0)

    return () => {
      onFrame = null
      cta.value?.removeEventListener('focusin', onCtaFocus)
      clearStyles()
    }
  })
})
</script>

<template>
  <section
    id="proces"
    ref="root"
    class="process"
    aria-labelledby="process-title"
  >
    <div
      ref="pin"
      class="process-pin"
    >
      <div class="process-stage">
        <div class="process-frame">
          <div class="process-photo">
            <div class="process-canvas-wrap">
              <StoneCanvas
                ref="stones"
                class="process-canvas"
                dataset="/data/stones-stepenice.json"
                :image="imageSrc"
                :ghost="emptySrc"
                :label="t('process.canvasLabel')"
                :motion="stoneMotion"
                fit="cover"
                @ready="onStonesReady"
              />
            </div>
            <div
              ref="sweep"
              class="process-sweep"
              aria-hidden="true"
            />
          </div>
          <span
            v-for="(step, i) in steps"
            :key="step.key"
            :ref="collect(markerEls, i)"
            class="process-marker"
            :style="{ top: `calc(${step.markerY}px * var(--f))` }"
            aria-hidden="true"
          >{{ step.number }}</span>
        </div>

        <svg
          class="process-links"
          :viewBox="`0 0 ${LINK_W} ${FRAME_H}`"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            v-for="(step, i) in steps"
            :key="step.key"
            :ref="collect(linkEls, i)"
            class="process-link"
            :d="step.link"
            pathLength="1"
          />
        </svg>

        <ol class="process-cards">
          <li
            v-for="(step, i) in steps"
            :key="step.key"
            :ref="collect(cardEls, i)"
            class="process-card"
            :data-active="i < doneCount ? 'true' : undefined"
            :style="{ top: `calc(${step.cardY}px * var(--f))` }"
          >
            <span
              class="process-card-number"
              aria-hidden="true"
            >{{ step.number }}</span>
            <h3 class="process-card-title">
              {{ step.title }}
            </h3>
            <p class="process-card-text">
              {{ step.text }}
            </p>
          </li>
        </ol>
      </div>

      <div
        class="process-shade"
        aria-hidden="true"
      />

      <div class="process-text">
        <p class="process-eyebrow">
          {{ t('process.eyebrow') }}
        </p>
        <h2
          id="process-title"
          class="process-title"
        >
          {{ t('process.title') }}
        </h2>
        <p class="process-lead">
          {{ t('process.text') }}
        </p>
        <p
          class="process-counter"
          aria-hidden="true"
        >
          {{ t('hero.counter') }} <span class="process-counter-value">{{ placed }}</span> / {{ total }}
        </p>
        <a
          ref="cta"
          class="btn btn--primary process-cta"
          href="#kontakt"
        >{{ t('process.cta') }}</a>
      </div>

      <div
        class="process-mobile-card"
        :class="{ 'is-visible': doneCount > 0 }"
        aria-hidden="true"
      >
        <div
          v-if="currentStep"
          :key="currentStep.key"
          class="process-mobile-step"
        >
          <span class="process-card-number">{{ currentStep.number }} / 0{{ STEPS }}</span>
          <p class="process-card-title">
            {{ currentStep.title }}
          </p>
          <p class="process-card-text">
            {{ currentStep.text }}
          </p>
        </div>
        <div class="process-dots">
          <span
            v-for="(step, i) in steps"
            :key="step.key"
            class="process-dot"
            :data-active="i < doneCount ? 'true' : undefined"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.process {
  --f: 1;

  position: relative;
  background: var(--c-bg);
}

.process-pin {
  position: relative;
  height: 100vh;
  height: 100svh;
  overflow: hidden;
  container-type: size;
}

.process-stage {
  position: absolute;
  top: 50%;
  right: 60px;
  translate: 0 -50%;
  width: calc((461px + 67px) * var(--f) + 312px);
  height: calc(820px * var(--f));
}

.process-frame {
  position: absolute;
  left: 0;
  top: 0;
  width: calc(461px * var(--f));
  height: 100%;
}

.process-photo {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 18px;
  background: var(--c-bg-deep);
}

.process-canvas-wrap {
  position: absolute;
  inset: 0;
}

.process-canvas {
  width: 100%;
  height: 100%;
}

.process-sweep {
  --sweep-x: -100%;

  position: absolute;
  inset: 0;
  overflow: hidden;
  opacity: 0;
  mix-blend-mode: soft-light;
  pointer-events: none;
}

.process-sweep::before {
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

.process-marker {
  position: absolute;
  left: 100%;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  translate: -50% -50%;
  border: 3px solid var(--c-bg);
  border-radius: var(--r-pill);
  background: var(--c-fire);
  font-family: var(--f-mono);
  font-size: 12px;
  font-weight: 500;
  color: var(--c-bg);
  transform: scale(0);
}

.process-links {
  position: absolute;
  left: calc(461px * var(--f));
  top: 0;
  width: calc(67px * var(--f));
  height: 100%;
  overflow: visible;
}

.process-link {
  fill: none;
  stroke: var(--c-fire);
  stroke-width: 2;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  vector-effect: non-scaling-stroke;
}

.process-cards {
  position: absolute;
  left: calc((461px + 67px) * var(--f));
  top: 0;
  width: 312px;
  height: 100%;
}

.process-card {
  position: absolute;
  left: 0;
  right: 0;
  translate: 0 -50%;
  padding: 16px 20px;
  border: 1.5px solid var(--c-border-2);
  border-radius: var(--r-md);
  background: var(--c-surface);
  opacity: 0;
  transition: border-color 0.4s;
}

.process-card[data-active] {
  border-color: var(--c-fire);
}

.process-card-number {
  font-family: var(--f-mono);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.12em;
  color: var(--c-fire);
}

.process-card-title {
  margin-top: 6px;
  font-family: var(--f-display);
  font-size: 22px;
  font-weight: 400;
  line-height: 1;
  text-transform: uppercase;
  color: var(--c-text);
}

.process-card-text {
  margin-top: 6px;
  font-size: 14px;
  line-height: 1.45;
  color: var(--c-text-2);
}

.process-shade {
  display: none;
}

.process-text {
  position: absolute;
  z-index: 2;
  left: 60px;
  top: 50%;
  translate: 0 -50%;
  width: min(440px, 100cqw - 480px - 528px * var(--f));
}

.process-eyebrow {
  font-family: var(--f-mono);
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--c-muted);
}

.process-title {
  margin-top: 20px;
  font-size: clamp(44px, 5cqw, 72px);
  color: var(--c-text);
}

.process-lead {
  margin-top: 20px;
  font-size: 18px;
  line-height: 1.55;
  color: var(--c-text-2);
}

.process-counter {
  margin-top: 28px;
  font-family: var(--f-mono);
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--c-faint);
  font-variant-numeric: tabular-nums;
}

.process-counter-value {
  color: var(--c-fire);
}

.process-cta {
  margin-top: 28px;
  white-space: normal;
  text-align: left;
  opacity: 0;
  pointer-events: none;
}

.process-mobile-card {
  display: none;
}

@media (max-width: 767px) {
  .process-stage,
  .process-frame {
    inset: 0;
    width: auto;
    height: auto;
    translate: none;
  }

  .process-photo {
    border-radius: 0;
  }

  .process-canvas-wrap {
    inset: 0 auto 0 50%;
    min-width: 100%;
    aspect-ratio: 882 / 1568;
    transform: translateX(-50%) translateX(-42px) scale(1.029);
  }

  .process-marker,
  .process-links {
    display: none;
  }

  .process-cards {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .process-shade {
    display: block;
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 380px;
    background: linear-gradient(
      to bottom,
      color-mix(in srgb, var(--c-bg-deep) 94%, transparent) 0%,
      color-mix(in srgb, var(--c-bg-deep) 80%, transparent) 55%,
      transparent 100%
    );
    pointer-events: none;
  }

  .process-text {
    left: 16px;
    right: 16px;
    top: calc(var(--nav-h) + 20px);
    translate: none;
    width: auto;
  }

  .process-eyebrow {
    font-size: 11px;
  }

  .process-title {
    margin-top: 10px;
    font-size: 36px;
  }

  .process-lead {
    margin-top: 10px;
    font-size: 15px;
    line-height: 1.5;
  }

  .process-counter {
    display: none;
  }

  .process-cta {
    min-height: 48px;
    margin-top: 14px;
    padding: 0 20px;
    font-size: 15px;
  }

  .process-mobile-card {
    position: absolute;
    left: 16px;
    right: 16px;
    bottom: 106px;
    z-index: 2;
    display: grid;
    gap: 12px;
    padding: 16px 18px;
    border: 1.5px solid var(--c-fire);
    border-radius: var(--r-md);
    background: color-mix(in srgb, var(--c-surface) 94%, transparent);
    opacity: 0;
    transform: translateY(16px);
    transition: opacity 0.3s, transform 0.3s;
  }

  .process-mobile-card.is-visible {
    opacity: 1;
    transform: none;
  }

  .process-mobile-step {
    animation: process-step-in 0.35s ease-out;
  }

  .process-dots {
    display: flex;
    gap: 6px;
  }

  .process-dot {
    width: 8px;
    height: 8px;
    border-radius: var(--r-pill);
    background: var(--c-border-3);
    transition: background-color 0.3s;
  }

  .process-dot[data-active] {
    background: var(--c-fire);
  }
}

@keyframes process-step-in {
  from {
    opacity: 0;
    transform: translateX(16px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .process-marker {
    transform: none;
  }

  .process-link {
    stroke-dashoffset: 0;
  }

  .process-card,
  .process-cta {
    opacity: 1;
    pointer-events: auto;
  }
}

@media (prefers-reduced-motion: reduce) and (max-width: 767px) {
  .process-pin {
    display: flex;
    flex-direction: column;
    gap: 20px;
    height: auto;
    padding: calc(var(--nav-h) + 20px) 16px 40px;
    container-type: inline-size;
  }

  .process-text {
    position: static;
    order: -1;
  }

  .process-shade,
  .process-mobile-card {
    display: none;
  }

  .process-stage {
    position: static;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .process-frame {
    position: relative;
    aspect-ratio: 882 / 1568;
  }

  .process-photo {
    border-radius: var(--r-md);
  }

  .process-canvas-wrap {
    inset: 0;
    min-width: 0;
    aspect-ratio: auto;
    transform: none;
  }

  .process-cards {
    position: static;
    display: grid;
    gap: 12px;
    width: auto;
    height: auto;
    overflow: visible;
    clip-path: none;
    white-space: normal;
  }

  .process-card {
    position: static;
    translate: none;
  }
}
</style>
