<script setup lang="ts">
import { gsap } from 'gsap'
import type { ComponentPublicInstance } from 'vue'
import { clamp01 } from '~/utils/progress'
import { MOTION_QUERIES } from '~/composables/useMotionPrefs'

const SLAB_PHOTOS = [
  '/images/rostilj.jpg',
  '/images/usluge-kamin.jpg',
  '/images/usluge-ograda.jpg',
  '/images/kapija.jpg',
  '/images/usluge-fasada.jpg',
  '/images/usluge-staza.jpg',
] as const

const TRANSITIONS = SLAB_PHOTOS.length - 1
const PIN_PER_SLAB = 0.8
const MAX_DEPTH = 2

const { t } = useI18n()
const { scrollTo } = useLenis()

const pad = (n: number) => String(n).padStart(2, '0')
const totalLabel = pad(SLAB_PHOTOS.length)

const slabs = computed(() => SLAB_PHOTOS.map((photo, i) => ({
  key: i + 1,
  number: pad(i + 1),
  title: t(`services.${i + 1}.title`),
  text: t(`services.${i + 1}.text`),
  alt: t(`services.${i + 1}.alt`),
  photo,
})))

const root = ref<HTMLElement | null>(null)
const near = ref(false)
let nearObserver: IntersectionObserver | undefined

onMounted(() => {
  if (!root.value) return
  nearObserver = new IntersectionObserver((entries) => {
    if (!entries.some(entry => entry.isIntersecting)) return
    near.value = true
    nearObserver?.disconnect()
  }, { rootMargin: '100% 0px' })
  nearObserver.observe(root.value)
})

onBeforeUnmount(() => nearObserver?.disconnect())
const pin = ref<HTMLElement | null>(null)
const slabEls: HTMLElement[] = []
const shadeEls: HTMLElement[] = []
const barEls: HTMLElement[] = []

function collect(list: HTMLElement[], i: number) {
  return (el: Element | ComponentPublicInstance | null) => {
    if (el instanceof HTMLElement) list[i] = el
  }
}
const current = ref(0)

function entered(t: number, i: number): number {
  return i === 0 ? 1 : clamp01(t - (i - 1))
}

function apply(t: number) {
  const enters = SLAB_PHOTOS.map((_, i) => entered(t, i))
  enters.forEach((e, j) => {
    let depth = 0
    for (let i = j + 1; i < enters.length; i++) depth += enters[i]!
    depth = Math.min(MAX_DEPTH, depth)
    const slab = slabEls[j]
    if (slab) {
      slab.style.transform = `translateY(${110 * (1 - e)}%) translateY(${-20 * depth}px) scale(${1 - 0.045 * depth})`
    }
    const shade = shadeEls[j]
    if (shade) shade.style.opacity = String(Math.min(0.65, 0.32 * depth))
    const bar = barEls[j]
    if (bar) bar.style.transform = `scaleX(${e})`
  })
  const index = Math.min(TRANSITIONS, Math.max(0, Math.round(t)))
  if (current.value !== index) current.value = index
}

function clearStyles() {
  for (const el of [...slabEls, ...shadeEls, ...barEls]) {
    el.removeAttribute('style')
  }
}

useGsap(root, (mm) => {
  mm.add(MOTION_QUERIES, (context) => {
    const { desktop, mobile } = (context.conditions ?? {}) as Record<keyof typeof MOTION_QUERIES, boolean>
    if (!desktop && !mobile) {
      current.value = 0
      return
    }

    const state = { p: 0 }
    const tween = gsap.to(state, {
      p: 1,
      ease: 'none',
      onUpdate: () => apply(state.p * TRANSITIONS),
      scrollTrigger: {
        trigger: pin.value,
        start: 'top top',
        end: () => `+=${PIN_PER_SLAB * window.innerHeight * TRANSITIONS}`,
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        snap: {
          snapTo: 1 / TRANSITIONS,
          inertia: false,
          duration: { min: 0.2, max: 0.6 },
          delay: 0.08,
          ease: 'power1.inOut',
        },
      },
    })

    const onFocus = (event: FocusEvent) => {
      const slab = (event.target as Element | null)?.closest<HTMLElement>('[data-slab]')
      const st = tween.scrollTrigger
      if (!slab || !st) return
      const index = Number(slab.dataset.slab)
      if (Math.abs(state.p * TRANSITIONS - index) < 0.05) return
      scrollTo(st.start + (st.end - st.start) * (index / TRANSITIONS), { immediate: true })
    }
    pin.value?.addEventListener('focusin', onFocus)

    apply(0)

    return () => {
      pin.value?.removeEventListener('focusin', onFocus)
      clearStyles()
    }
  })
})
</script>

<template>
  <section
    id="usluge"
    ref="root"
    class="services"
    :class="{ 'is-near': near }"
    aria-labelledby="services-title"
  >
    <div
      ref="pin"
      class="services-pin"
    >
      <header class="services-head">
        <h2
          id="services-title"
          class="services-title"
        >
          {{ t('services.title') }}
        </h2>
        <div
          class="services-progress"
          aria-hidden="true"
        >
          <p class="services-counter">
            <span class="services-counter-current">{{ pad(current + 1) }}</span> / {{ totalLabel }}
          </p>
          <div class="services-bars">
            <span
              v-for="(slab, i) in slabs"
              :key="slab.key"
              class="services-bar"
            >
              <span
                :ref="collect(barEls, i)"
                class="services-bar-fill"
              />
            </span>
          </div>
        </div>
      </header>

      <ol class="services-stack">
        <li
          v-for="(slab, i) in slabs"
          :key="slab.key"
          :ref="collect(slabEls, i)"
          class="services-slab"
          :data-slab="i"
        >
          <div class="services-slab-text">
            <p
              class="services-slab-number"
              aria-hidden="true"
            >
              {{ slab.number }} / {{ totalLabel }}
            </p>
            <h3 class="services-slab-title">
              {{ slab.title }}
            </h3>
            <p class="services-slab-body">
              {{ slab.text }}
            </p>
            <a
              class="btn btn--secondary services-slab-cta"
              href="#kontakt"
            >{{ t('services.cta') }}</a>
          </div>
          <div class="services-slab-photo">
            <NuxtImg
              :src="slab.photo"
              :alt="slab.alt"
              format="webp"
              sizes="xs:100vw sm:100vw md:50vw lg:50vw xl:660px"
              loading="lazy"
              decoding="async"
            />
          </div>
          <span
            :ref="collect(shadeEls, i)"
            class="services-slab-shade"
            aria-hidden="true"
          />
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.services {
  position: relative;
  background: var(--c-bg);
}

.services-pin {
  display: flex;
  flex-direction: column;
  gap: 28px;
  height: 100vh;
  height: 100svh;
  padding: calc(var(--nav-h) + 32px) 60px 40px;
  overflow: hidden;
}

.services-head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
}

.services-title {
  font-size: clamp(40px, 5vw, 72px);
  color: var(--c-text);
}

.services-progress {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
}

.services-counter {
  font-family: var(--f-mono);
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0.12em;
  color: var(--c-faint);
  font-variant-numeric: tabular-nums;
}

.services-counter-current {
  color: var(--c-fire);
}

.services-bars {
  display: flex;
  gap: 6px;
}

.services-bar {
  width: 36px;
  height: 3px;
  overflow: hidden;
  border-radius: var(--r-pill);
  background: var(--c-border-2);
}

.services-bar-fill {
  display: block;
  width: 100%;
  height: 100%;
  background: var(--c-fire);
  transform: scaleX(0);
  transform-origin: 0 50%;
}

.services-bar:first-child .services-bar-fill {
  transform: none;
}

.services-stack {
  position: relative;
  flex: 1;
  min-height: 0;
  margin-top: 16px;
}

.services-slab {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  overflow: hidden;
  border: 1px solid var(--c-border);
  border-radius: var(--r-xl);
  background: var(--c-surface);
  transform-origin: 50% 0;
}

.services-slab:not(:first-child) {
  transform: translateY(110%);
}

.services-slab-text {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  padding: 56px;
}

.services-slab-number {
  font-family: var(--f-mono);
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0.12em;
  color: var(--c-fire);
}

.services-slab-title {
  margin: 16px 0 20px;
  font-size: 54px;
  color: var(--c-text);
}

.services-slab-body {
  max-width: 440px;
  font-size: 18px;
  line-height: 1.55;
  color: var(--c-text-2);
}

.services-slab-cta {
  margin-top: 32px;
}

.services-slab-photo {
  position: relative;
  min-height: 0;
  background: var(--c-bg-deep);
}

.services-slab-photo img {
  display: none;
}

.is-near .services-slab-photo img {
  display: block;
}

.services-slab-photo img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.services-slab-shade {
  position: absolute;
  inset: 0;
  background: var(--c-bg-deep);
  opacity: 0;
  pointer-events: none;
}

@media (max-width: 1079px) {
  .services-pin {
    padding-inline: 40px;
  }

  .services-slab-text {
    padding: 40px;
  }

  .services-slab-title {
    font-size: 42px;
  }

  .services-slab-body {
    font-size: 16px;
  }
}

@media (max-width: 767px) {
  .services-pin {
    gap: 16px;
    padding: calc(var(--nav-h) + 20px) 16px 106px;
    clip-path: inset(0 0 90px 0);
  }

  .services-title {
    font-size: 36px;
  }

  .services-stack {
    margin-top: 28px;
  }

  .services-progress {
    gap: 8px;
  }

  .services-counter {
    font-size: 12px;
  }

  .services-bar {
    width: 20px;
  }

  .services-slab {
    grid-template-columns: 1fr;
    grid-template-rows: 250px 1fr;
    border-radius: var(--r-lg);
  }

  .services-slab-photo {
    order: -1;
  }

  .services-slab-text {
    justify-content: flex-start;
    padding: 20px;
  }

  .services-slab-number {
    font-size: 12px;
  }

  .services-slab-title {
    margin: 10px 0 12px;
    font-size: 30px;
  }

  .services-slab-body {
    font-size: 15px;
    line-height: 1.5;
  }

  .services-slab-cta {
    min-height: 48px;
    margin-top: 20px;
    font-size: 15px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .services-pin {
    height: auto;
    overflow: visible;
    clip-path: none;
  }

  .services-progress {
    display: none;
  }

  .services-stack {
    display: flex;
    flex-direction: column;
    gap: 24px;
    margin-top: 0;
  }

  .services-slab,
  .services-slab:not(:first-child) {
    position: relative;
    inset: auto;
    min-height: 560px;
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) and (max-width: 767px) {
  .services-pin {
    padding-bottom: 40px;
  }

  .services-slab,
  .services-slab:not(:first-child) {
    min-height: 0;
  }

  .services-slab-text {
    padding-bottom: 28px;
  }
}
</style>
