<script setup lang="ts">
import { gsap } from 'gsap'
import type StoneCanvas from '~/components/stone/StoneCanvas.vue'
import type { Point, StoneMotion, StoneRenderer } from '~/utils/stoneRenderer'
import { backOut, easeOut } from '~/utils/easing'
import { segment } from '~/utils/progress'
import { ADDRESS_LINE, BUSINESS_NAME, DIRECTIONS_URL, PHONE_DISPLAY, PHONE_HREF, VIBER_HREF } from '~/utils/contact'
import { MOTION_QUERIES } from '~/composables/useMotionPrefs'

const FRAME_W = 860
const FRAME_H = 780
const IMAGE_W = 864
const IMAGE_H = 784
const VESELA: Point = [0.336, 0.7718]
const CENTRE: Point = [0.6709, 0.3705]
const ROUTE_CONTROL: Point = [470, 470]
const RINGS = [200, 420, 680] as const
const DESKTOP_PIN = 3
const MOBILE_PIN = 1600

function toFrame([nx, ny]: Point): Point {
  const scale = Math.max(FRAME_W / IMAGE_W, FRAME_H / IMAGE_H)
  const x = (FRAME_W - IMAGE_W * scale) / 2 + nx * IMAGE_W * scale
  const y = (FRAME_H - IMAGE_H * scale) / 2 + ny * IMAGE_H * scale
  return [Math.round(x * 10) / 10, Math.round(y * 10) / 10]
}

const vesela = toFrame(VESELA)
const centre = toFrame(CENTRE)
const routePath = `M${centre[0]} ${centre[1]} Q${ROUTE_CONTROL[0]} ${ROUTE_CONTROL[1]} ${vesela[0]} ${vesela[1]}`
const routeMid: Point = [
  0.25 * centre[0] + 0.5 * ROUTE_CONTROL[0] + 0.25 * vesela[0],
  0.25 * centre[1] + 0.5 * ROUTE_CONTROL[1] + 0.25 * vesela[1],
]

const at = ([x, y]: Point) => ({ left: `${(x / FRAME_W) * 100}%`, top: `${(y / FRAME_H) * 100}%` })

const { t } = useI18n()
const img = useImage()

const mapSrc = img('/images/mapa-bugojno-dark.jpg', { format: 'webp', quality: 90 })
const badgeSrc = img('/images/kapija.jpg', { width: 192, format: 'webp', quality: 90 })

const isMobile = ref(false)

const stoneMotion = computed<StoneMotion>(() => ({
  span: 0.49,
  dur: 0.06,
  drop: isMobile.value ? [72, 168] : [120, 280],
  rot: 40,
  scaleFrom: 0.55,
}))

const root = ref<HTMLElement | null>(null)
const pin = ref<HTMLElement | null>(null)
const frame = ref<HTMLElement | null>(null)
const marker = ref<HTMLElement | null>(null)
const shadow = ref<HTMLElement | null>(null)
const card = ref<HTMLElement | null>(null)
const centreEl = ref<HTMLElement | null>(null)
const route = ref<SVGPathElement | null>(null)
const distance = ref<HTMLElement | null>(null)
const stones = ref<InstanceType<typeof StoneCanvas> | null>(null)
const ringEls: HTMLElement[] = []

function collect<T extends Element>(list: T[], i: number) {
  return (el: unknown) => {
    if (el instanceof Element) list[i] = el as T
  }
}

let current = 0
let onFrame: ((p: number) => void) | null = null
let resizeObserver: ResizeObserver | undefined

function measure() {
  const pinEl = pin.value
  const frameEl = frame.value
  const rootEl = root.value
  if (!pinEl || !frameEl || !rootEl) return
  const fit = Math.min(1, (pinEl.clientHeight - 120) / FRAME_H, (pinEl.clientWidth - 580) / FRAME_W)
  rootEl.style.setProperty('--f', Math.max(0.5, fit).toFixed(4))
  rootEl.style.setProperty('--s', (frameEl.clientWidth / FRAME_W).toFixed(4))
}

function onStonesReady(_renderer: StoneRenderer) {
  if (onFrame) onFrame(current)
  else stones.value?.render(current)
}

function apply(p: number) {
  stones.value?.render(p)

  const drop = segment(p, 0.5, 0.6)
  const fall = drop <= 0 ? 0 : backOut(drop)
  if (marker.value) {
    marker.value.style.opacity = drop > 0 ? '1' : '0'
    marker.value.style.transform = `translateY(calc(${-420 * (1 - fall)}px * var(--s)))`
  }
  if (shadow.value) {
    shadow.value.style.opacity = String(0.6 * drop)
    shadow.value.style.transform = `scale(${0.3 + 0.7 * drop})`
  }

  const cardIn = easeOut(segment(p, 0.6, 0.68))
  if (card.value) {
    card.value.style.opacity = String(cardIn)
    card.value.style.transform = `translateX(${20 * (1 - cardIn)}px)`
  }

  const centreIn = segment(p, 0.62, 0.68)
  if (centreEl.value) {
    centreEl.value.style.opacity = String(centreIn)
    centreEl.value.style.transform = `scale(${0.6 + 0.4 * easeOut(centreIn)})`
  }

  if (route.value) route.value.style.strokeDashoffset = String(1 - easeOut(segment(p, 0.64, 0.8)))
  if (distance.value) distance.value.style.opacity = String(segment(p, 0.78, 0.82))

  ringEls.forEach((ring, i) => {
    const local = segment(p, 0.7 + i * 0.05, 0.85 + i * 0.05)
    ring.style.opacity = local > 0 && local < 1 ? String(0.7 * (1 - local)) : '0'
    ring.style.transform = `scale(${0.15 + 0.85 * easeOut(local)})`
  })
}

function clearStyles() {
  for (const el of [marker.value, shadow.value, card.value, centreEl.value, route.value, distance.value, ...ringEls]) {
    el?.removeAttribute('style')
  }
}

onMounted(() => {
  measure()
  resizeObserver = new ResizeObserver(measure)
  if (pin.value) resizeObserver.observe(pin.value)
  if (frame.value) resizeObserver.observe(frame.value)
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
      stones.value?.render(1)
      return
    }

    isMobile.value = mobile
    const state = { p: 0 }
    const update = (p: number) => {
      current = p
      apply(p)
    }
    onFrame = update

    gsap.to(state, {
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
        onRefresh: measure,
      },
    })

    update(0)

    return () => {
      onFrame = null
      clearStyles()
    }
  })
})
</script>

<template>
  <section
    id="kontakt"
    ref="root"
    class="contact"
    aria-labelledby="contact-title"
  >
    <div
      ref="pin"
      class="contact-pin"
    >
      <div class="contact-copy">
        <div class="contact-head">
          <p class="contact-eyebrow">
            {{ t('contact.eyebrow') }}
          </p>
          <h2
            id="contact-title"
            class="contact-title"
          >
            {{ t('contact.title') }}
          </h2>
        </div>
        <div class="contact-info">
          <p class="contact-text">
            {{ t('contact.text') }}
          </p>
          <a
            class="contact-phone"
            :href="PHONE_HREF"
          >{{ PHONE_DISPLAY }}</a>
          <div class="contact-actions">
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
              {{ t('contact.call') }}
            </a>
            <a
              class="btn btn--secondary"
              :href="VIBER_HREF"
            >Viber</a>
            <a
              class="btn btn--secondary"
              :href="DIRECTIONS_URL"
              target="_blank"
              rel="noopener"
            >{{ t('contact.directions') }}</a>
          </div>
        </div>
      </div>

      <div
        ref="frame"
        class="contact-frame"
      >
        <StoneCanvas
          ref="stones"
          class="contact-canvas"
          dataset="/data/stones-mapa.json"
          :image="mapSrc"
          :label="t('contact.canvasLabel')"
          :motion="stoneMotion"
          fit="cover"
          @ready="onStonesReady"
        />

        <svg
          class="contact-route"
          :viewBox="`0 0 ${FRAME_W} ${FRAME_H}`"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <path
            ref="route"
            :d="routePath"
            pathLength="1"
          />
        </svg>

        <span
          v-for="(size, i) in RINGS"
          :key="size"
          :ref="collect(ringEls, i)"
          class="contact-ring"
          :style="{ ...at(vesela), '--ring': `${size}px` }"
          aria-hidden="true"
        />

        <span
          ref="centreEl"
          class="contact-centre"
          :style="at(centre)"
          aria-hidden="true"
        >
          <span class="contact-centre-dot" />
          <span class="contact-centre-label">{{ t('contact.centre') }}</span>
        </span>

        <span
          ref="distance"
          class="contact-distance"
          :style="at(routeMid)"
          aria-hidden="true"
        >{{ t('contact.distance') }}</span>

        <span
          class="contact-anchor"
          :style="at(vesela)"
          aria-hidden="true"
        >
          <span
            ref="shadow"
            class="contact-shadow"
          />
          <span
            ref="marker"
            class="contact-marker"
          >
            <span class="contact-badge">
              <img
                :src="badgeSrc"
                alt=""
                width="96"
                height="96"
                loading="lazy"
              >
            </span>
            <span class="contact-pointer" />
          </span>
        </span>

        <div
          ref="card"
          class="contact-card"
          :style="at(vesela)"
        >
          <p class="contact-card-name">
            {{ BUSINESS_NAME }}
          </p>
          <p class="contact-card-address">
            {{ ADDRESS_LINE }}
          </p>
        </div>

        <p class="contact-osm">
          © OpenStreetMap contributors
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.contact {
  --f: 1;
  --s: 1;

  position: relative;
  background: var(--c-bg);
}

.contact-pin {
  position: relative;
  height: 100vh;
  height: 100svh;
  overflow: hidden;
  container-type: size;
}

.contact-copy {
  position: absolute;
  z-index: 2;
  left: 80px;
  top: 50%;
  translate: 0 -50%;
  width: min(420px, 100cqw - 160px - 860px * var(--f));
}

.contact-eyebrow {
  font-family: var(--f-mono);
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--c-muted);
}

.contact-title {
  margin-top: 20px;
  font-size: clamp(44px, 5cqw, 72px);
  color: var(--c-text);
}

.contact-text {
  margin-top: 20px;
  font-size: 18px;
  line-height: 1.55;
  color: var(--c-text-2);
}

.contact-phone {
  display: inline-block;
  margin-top: 24px;
  font-family: var(--f-display);
  font-size: 40px;
  line-height: 1;
  color: var(--c-fire);
}

.contact-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 28px;
}

.contact-frame {
  position: absolute;
  right: 40px;
  top: 50%;
  translate: 0 -50%;
  width: calc(860px * var(--f));
  aspect-ratio: 860 / 780;
  overflow: hidden;
  border-radius: 22px;
  background: var(--c-bg-deep);
}

.contact-canvas,
.contact-route {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.contact-route {
  pointer-events: none;
}

.contact-route path {
  fill: none;
  stroke: var(--c-ember);
  stroke-width: 3.5;
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  vector-effect: non-scaling-stroke;
}

.contact-ring {
  position: absolute;
  width: calc(var(--ring) * var(--s));
  height: calc(var(--ring) * var(--s));
  margin: calc(var(--ring) * var(--s) / -2) 0 0 calc(var(--ring) * var(--s) / -2);
  border: 2px solid var(--c-fire);
  border-radius: 50%;
  opacity: 0;
  pointer-events: none;
}

.contact-centre {
  position: absolute;
  display: flex;
  align-items: center;
  gap: 8px;
  translate: -7px -50%;
  opacity: 0;
  transform-origin: 7px 50%;
}

.contact-centre-dot {
  width: 14px;
  height: 14px;
  border: 3px solid var(--c-bg-deep);
  border-radius: 50%;
  background: var(--c-ember);
}

.contact-centre-label,
.contact-distance {
  padding: 4px 8px;
  border-radius: var(--r-pill);
  background: color-mix(in srgb, var(--c-bg-deep) 82%, transparent);
  font-family: var(--f-mono);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.06em;
  white-space: nowrap;
  color: var(--c-text);
}

.contact-distance {
  position: absolute;
  translate: calc(-100% - 14px) -50%;
  color: var(--c-ember);
  opacity: 0;
}

.contact-anchor {
  position: absolute;
  width: 0;
  height: 0;
}

.contact-shadow {
  position: absolute;
  left: -22px;
  top: -6px;
  width: 44px;
  height: 12px;
  border-radius: 50%;
  background: radial-gradient(closest-side, color-mix(in srgb, var(--c-bg-deep) 90%, transparent), transparent);
  opacity: 0;
}

.contact-marker {
  --badge: max(56px, 88px * var(--s));

  position: absolute;
  left: calc(var(--badge) / -2);
  bottom: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: var(--badge);
  opacity: 0;
}

.contact-badge {
  width: var(--badge);
  height: var(--badge);
  overflow: hidden;
  border: 5px solid var(--c-fire);
  border-radius: 50%;
  background: var(--c-bg-deep);
  box-shadow: 0 12px 28px color-mix(in srgb, var(--c-bg-deep) 70%, transparent);
}

.contact-badge img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.contact-pointer {
  width: 0;
  height: 0;
  margin-top: -2px;
  border-left: 10px solid transparent;
  border-right: 10px solid transparent;
  border-top: 16px solid var(--c-fire);
}

.contact-card {
  position: absolute;
  z-index: 1;
  translate: calc(max(56px, 88px * var(--s)) / 2 + 18px) calc(-100% - 36px * var(--s));
  padding: 12px 16px;
  border-radius: var(--r-sm);
  background: var(--c-text);
  box-shadow: 0 12px 28px color-mix(in srgb, var(--c-bg-deep) 60%, transparent);
  white-space: nowrap;
  opacity: 0;
}

.contact-card-name {
  font-size: 15px;
  font-weight: 700;
  color: var(--c-bg);
}

.contact-card-address {
  margin-top: 2px;
  font-size: 13px;
  color: var(--c-surface-2);
}

.contact-osm {
  position: absolute;
  right: 0;
  bottom: 0;
  z-index: 2;
  padding: 4px 10px;
  border-top-left-radius: var(--r-sm);
  background: color-mix(in srgb, var(--c-bg-deep) 80%, transparent);
  font-size: 11px;
  color: var(--c-muted);
}

@media (max-width: 1079px) {
  .contact-copy {
    left: 40px;
    width: min(400px, 100cqw - 120px - 860px * var(--f));
  }

  .contact-phone {
    font-size: 34px;
  }
}

@media (max-width: 767px) {
  .contact-pin {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: calc(var(--nav-h) + 20px) 16px 90px;
  }

  .contact-copy {
    display: contents;
  }

  .contact-eyebrow {
    font-size: 11px;
  }

  .contact-title {
    margin-top: 8px;
    font-size: 34px;
  }

  .contact-frame {
    position: relative;
    right: auto;
    top: auto;
    translate: none;
    width: 100%;
    flex: none;
    border-radius: var(--r-md);
  }

  .contact-info {
    order: 2;
  }

  .contact-text {
    margin-top: 0;
    font-size: 14px;
    line-height: 1.45;
  }

  .contact-phone {
    margin-top: 10px;
    font-size: 32px;
  }

  .contact-actions {
    gap: 8px;
    margin-top: 12px;
  }

  .contact-actions .btn {
    min-height: 46px;
    padding: 0 16px;
    font-size: 15px;
  }

  .contact-centre-label,
  .contact-distance {
    padding: 2px 6px;
    font-size: 10px;
  }

  .contact-centre {
    flex-direction: row-reverse;
    translate: calc(-100% + 7px) -50%;
    transform-origin: calc(100% - 7px) 50%;
  }

  .contact-distance {
    translate: 12px -50%;
  }

  .contact-card {
    translate: -50% 10px;
    padding: 8px 10px;
    text-align: center;
  }

  .contact-card-name {
    font-size: 12px;
  }

  .contact-card-address {
    font-size: 11px;
  }

  .contact-pointer {
    border-left-width: 7px;
    border-right-width: 7px;
    border-top-width: 11px;
  }

  .contact-badge {
    border-width: 4px;
  }

  .contact-osm {
    padding: 2px 8px;
    font-size: 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .contact-pin {
    display: flex;
    align-items: center;
    gap: 40px;
    height: auto;
    padding: 120px 40px 80px 80px;
    container-type: inline-size;
  }

  .contact-copy {
    position: static;
    flex: none;
    translate: none;
    width: min(420px, 36cqw);
  }

  .contact-frame {
    position: relative;
    right: auto;
    top: auto;
    translate: none;
    flex: 1;
    width: auto;
  }

  .contact-marker,
  .contact-card,
  .contact-centre,
  .contact-distance {
    opacity: 1;
  }

  .contact-shadow {
    opacity: 0.6;
  }

  .contact-route path {
    stroke-dashoffset: 0;
  }
}

@media (prefers-reduced-motion: reduce) and (max-width: 767px) {
  .contact-pin {
    flex-direction: column;
    align-items: stretch;
    gap: 16px;
    padding: calc(var(--nav-h) + 20px) 16px 40px;
  }

  .contact-frame {
    flex: none;
    width: 100%;
  }
}
</style>
