<script setup lang="ts">
import { gsap } from 'gsap'
import { backOut, easeOut } from '~/utils/easing'
import { clamp01, segment } from '~/utils/progress'
import { FACEBOOK_URL } from '~/utils/contact'
import { FACEBOOK_PAGE_NAME, FACEBOOK_REELS_URL, FACEBOOK_STATS, REELS, formatCompact } from '~/utils/facebook'
import { MOTION_QUERIES } from '~/composables/useMotionPrefs'

interface Fan {
  dx: number
  dy: number
  rot: number
}

const DESKTOP_FAN: Fan[] = [
  { dx: -320, dy: -70, rot: -11 },
  { dx: -245, dy: 150, rot: -5 },
  { dx: 255, dy: -90, rot: 9 },
  { dx: 300, dy: 130, rot: 12 },
]
const MOBILE_FAN: Fan[] = [
  { dx: -118, dy: -40, rot: -10 },
  { dx: -104, dy: 96, rot: -5 },
  { dx: 104, dy: -50, rot: 9 },
  { dx: 118, dy: 88, rot: 12 },
]
const CARD_REELS = [1, 2, 3, 4] as const
const HEARTS = ['fire', 'ember', 'flame', 'fire', 'ember'] as const
const STORY_START = 0.3
const STORY_SPAN = 0.68
const DESKTOP_PIN = 4
const MOBILE_PIN = 2400

const { t, tm, rt, locale } = useI18n()
const { scrollTo } = useLenis()
const img = useImage()

const avatarSrc = img('/images/kapija.jpg', { width: 96, format: 'webp', quality: 90 })
const titles = computed(() => (tm('fb.reels') as unknown[]).map(m => rt(m as Parameters<typeof rt>[0])))

const reels = computed(() => REELS.map((reel, i) => {
  const title = titles.value[i] ?? ''
  const views = `${formatCompact(reel.views, locale.value)} ${t('fb.reelViews')}`
  return {
    key: reel.image,
    src: img(reel.image, { format: 'webp', quality: 90 }),
    card: img.getSizes(reel.image, {
      sizes: 'xs:112px sm:112px md:190px lg:190px xl:190px',
      modifiers: { format: 'webp', quality: 90 },
    }),
    title,
    views,
    label: `${title}, ${views}. ${t('fb.watch')}`,
  }
}))

const cards = computed(() => CARD_REELS.map((reelIndex, i) => ({
  ...reels.value[reelIndex]!,
  style: {
    '--dx': `${DESKTOP_FAN[i]!.dx}px`,
    '--dy': `${DESKTOP_FAN[i]!.dy}px`,
    '--rot': `${DESKTOP_FAN[i]!.rot}deg`,
    '--mdx': `${MOBILE_FAN[i]!.dx}px`,
    '--mdy': `${MOBILE_FAN[i]!.dy}px`,
    '--mrot': `${MOBILE_FAN[i]!.rot}deg`,
  },
})))

const reelIndex = ref(0)
const countT = ref(0)
const live = ref(false)
const activeReel = computed(() => reels.value[reelIndex.value]!)

const stats = computed(() => {
  const k = countT.value
  return [
    { key: 'views', value: `${formatCompact(FACEBOOK_STATS.views * k, locale.value)}+`, label: t('fb.stats.views') },
    { key: 'followers', value: formatCompact(FACEBOOK_STATS.followers * k, locale.value), label: t('fb.stats.followers') },
    { key: 'reels', value: formatCompact(FACEBOOK_STATS.reels * k, locale.value), label: t('fb.stats.reels') },
  ]
})

const root = ref<HTMLElement | null>(null)
const pin = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const head = ref<HTMLElement | null>(null)
const statsEl = ref<HTMLElement | null>(null)
const actions = ref<HTMLElement | null>(null)
const phone = ref<HTMLElement | null>(null)
const glow = ref<HTMLElement | null>(null)
const cardEls: HTMLElement[] = []
const imageEls: HTMLElement[] = []
const barEls: HTMLElement[] = []

function collect<T extends Element>(list: T[], i: number) {
  return (el: unknown) => {
    if (el instanceof Element) list[i] = el as T
  }
}

let resizeObserver: ResizeObserver | undefined

function measure() {
  const pinEl = pin.value
  const stageEl = stage.value
  if (!pinEl || !stageEl || !root.value) return
  const mobile = window.matchMedia('(max-width: 767px)').matches
  const fit = mobile
    ? Math.min(1, stageEl.clientHeight / 420, pinEl.clientWidth / 390)
    : Math.min(1, (pinEl.clientWidth - 600) / 860, (pinEl.clientHeight - 120) / 700)
  root.value.style.setProperty('--f', Math.max(0.55, fit).toFixed(4))
}

function setStory(p: number) {
  const r = clamp01((p - STORY_START) / STORY_SPAN) * REELS.length
  const index = Math.min(REELS.length - 1, Math.floor(r))
  const sub = p < STORY_START ? 0 : Math.min(1, r - index)
  if (reelIndex.value !== index) reelIndex.value = index
  barEls.forEach((bar, j) => {
    const fill = p < STORY_START ? 0 : j < index ? 1 : j === index ? sub : 0
    bar.style.transform = `scaleX(${fill})`
  })
  imageEls.forEach((el, j) => {
    el.style.transform = `scale(${j === index ? 1.04 + 0.08 * sub : 1.04})`
  })
}

function apply(p: number, fan: Fan[], rise: number) {
  const e = easeOut(segment(p, 0, 0.22))
  if (phone.value) {
    phone.value.style.transform = `translateY(${rise * (1 - e)}px) rotate(${-8 * (1 - e)}deg)`
  }
  if (glow.value) glow.value.style.opacity = String(e)
  for (const el of [head.value, statsEl.value, actions.value]) {
    if (!el) continue
    el.style.opacity = String(e)
    el.style.transform = `translateY(${24 * (1 - e)}px)`
  }

  cardEls.forEach((el, i) => {
    const from = 0.14 + i * 0.05
    const local = segment(p, from, from + 0.11)
    const k = local <= 0 ? 0 : backOut(local)
    const f = fan[i]!
    el.style.transform = `translate(${f.dx * k}px, ${f.dy * k}px) rotate(${f.rot * k}deg)`
  })

  countT.value = easeOut(segment(p, 0.18, 0.58))
  setStory(p)
}

function clearStyles() {
  for (const el of [phone.value, glow.value, head.value, statsEl.value, actions.value, ...cardEls, ...imageEls, ...barEls]) {
    el?.removeAttribute('style')
  }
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
      countT.value = 1
      reelIndex.value = 0
      live.value = false
      return
    }

    const fan = mobile ? MOBILE_FAN : DESKTOP_FAN
    const rise = mobile ? 160 : 240
    const state = { p: 0 }
    let inView = false
    let current = 0

    const update = (p: number) => {
      current = p
      apply(p, fan, rise)
      live.value = inView && p > STORY_START
    }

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
        onRefresh: measure,
        onToggle: (self) => {
          inView = self.isActive
          update(state.p)
        },
      },
    })

    const reveal = (min: number, target: number) => () => {
      const st = tween.scrollTrigger
      if (!st || current >= min) return
      scrollTo(st.start + (st.end - st.start) * target, { immediate: true })
    }
    const onCopyFocus = reveal(0.22, 0.25)
    const onStageFocus = reveal(0.4, 0.45)
    actions.value?.addEventListener('focusin', onCopyFocus)
    stage.value?.addEventListener('focusin', onStageFocus)

    update(0)

    return () => {
      live.value = false
      actions.value?.removeEventListener('focusin', onCopyFocus)
      stage.value?.removeEventListener('focusin', onStageFocus)
      clearStyles()
    }
  })
})
</script>

<template>
  <section
    id="facebook"
    ref="root"
    class="fb"
    aria-labelledby="fb-title"
  >
    <div
      ref="pin"
      class="fb-pin"
    >
      <div class="fb-copy">
        <div
          ref="head"
          class="fb-head"
        >
          <p class="fb-eyebrow">
            {{ t('fb.eyebrow') }}
          </p>
          <h2
            id="fb-title"
            class="fb-title"
          >
            {{ t('fb.title') }}
          </h2>
          <p class="fb-lead">
            {{ t('fb.text') }}
          </p>
        </div>

        <dl
          ref="statsEl"
          class="fb-stats"
        >
          <div
            v-for="stat in stats"
            :key="stat.key"
            class="fb-stat"
          >
            <dt class="fb-stat-label">
              {{ stat.label }}
            </dt>
            <dd class="fb-stat-value">
              {{ stat.value }}
            </dd>
          </div>
        </dl>

        <div
          ref="actions"
          class="fb-actions"
        >
          <a
            class="btn btn--primary fb-follow"
            :href="FACEBOOK_URL"
            target="_blank"
            rel="noopener"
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
              <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
            </svg>
            {{ t('fb.follow') }}
          </a>
          <a
            class="btn btn--secondary fb-all"
            :href="FACEBOOK_REELS_URL"
            target="_blank"
            rel="noopener"
          >{{ t('fb.all') }}</a>
        </div>
      </div>

      <div
        ref="stage"
        class="fb-stage"
      >
        <div class="fb-center">
          <div
            ref="glow"
            class="fb-glow"
            aria-hidden="true"
          />

          <a
            v-for="(card, i) in cards"
            :key="card.key"
            :ref="collect(cardEls, i)"
            class="fb-card"
            :style="card.style"
            :href="FACEBOOK_REELS_URL"
            target="_blank"
            rel="noopener"
            :aria-label="card.label"
          >
            <img
              :src="card.card.src"
              :srcset="card.card.srcset"
              :sizes="card.card.sizes"
              alt=""
              width="382"
              height="682"
              loading="lazy"
              decoding="async"
            >
            <span
              class="fb-card-views"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
              ><path d="M8 5v14l11-7z" /></svg>
              {{ card.views }}
            </span>
          </a>

          <div
            ref="phone"
            class="fb-phone"
            :class="{ 'is-live': live }"
          >
            <a
              class="fb-screen"
              :href="FACEBOOK_REELS_URL"
              target="_blank"
              rel="noopener"
              :aria-label="`${FACEBOOK_PAGE_NAME} ${activeReel.title} ${activeReel.views} – ${t('fb.watch')}`"
            >
              <img
                v-for="(reel, i) in reels"
                :key="reel.key"
                :ref="collect(imageEls, i)"
                class="fb-story-image"
                :class="{ 'is-active': i === reelIndex }"
                :src="reel.src"
                alt=""
                width="382"
                height="682"
                loading="lazy"
                decoding="async"
              >
              <span
                class="fb-story-shade"
                aria-hidden="true"
              />
              <span
                class="fb-story-bars"
                aria-hidden="true"
              >
                <span
                  v-for="(reel, i) in reels"
                  :key="reel.key"
                  class="fb-story-bar"
                >
                  <span
                    :ref="collect(barEls, i)"
                    class="fb-story-fill"
                  />
                </span>
              </span>
              <span
                class="fb-story-author"
                aria-hidden="true"
              >
                <img
                  class="fb-story-avatar"
                  :src="avatarSrc"
                  alt=""
                  width="48"
                  height="48"
                  loading="lazy"
                >
                {{ FACEBOOK_PAGE_NAME }}
              </span>
              <span
                class="fb-story-meta"
                aria-hidden="true"
              >
                <span class="fb-story-title">{{ activeReel.title }}</span>
                <span class="fb-story-views">
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  ><path d="M8 5v14l11-7z" /></svg>
                  {{ activeReel.views }}
                </span>
              </span>
            </a>
            <span
              class="fb-hearts"
              aria-hidden="true"
            >
              <svg
                v-for="(tone, i) in HEARTS"
                :key="i"
                class="fb-heart"
                :class="`fb-heart-${tone}`"
                :style="{ '--i': i }"
                viewBox="0 0 24 24"
              >
                <path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.1 0 3.6 1.2 4.4 2.5h2c.8-1.3 2.3-2.5 4.4-2.5 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z" />
              </svg>
            </span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.fb {
  --f: 1;

  position: relative;
  background: var(--c-bg);
}

.fb-pin {
  position: relative;
  height: 100vh;
  height: 100svh;
  overflow: hidden;
  container-type: size;
}

.fb-copy {
  position: absolute;
  z-index: 2;
  left: 80px;
  top: 50%;
  translate: 0 -50%;
  width: min(470px, 100cqw - 120px - 860px * var(--f));
}

.fb-head,
.fb-stats,
.fb-actions {
  opacity: 0;
}

.fb-eyebrow {
  font-family: var(--f-mono);
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--c-muted);
}

.fb-title {
  margin-top: 20px;
  font-size: clamp(44px, 5cqw, 72px);
  color: var(--c-text);
}

.fb-lead {
  margin-top: 20px;
  font-size: 18px;
  line-height: 1.55;
  color: var(--c-text-2);
}

.fb-stats {
  display: grid;
  grid-template-columns: repeat(3, auto);
  justify-content: start;
  gap: 32px;
  margin-top: 36px;
}

.fb-stat {
  display: flex;
  flex-direction: column-reverse;
  gap: 6px;
}

.fb-stat-value {
  font-family: var(--f-display);
  font-size: 44px;
  line-height: 1;
  color: var(--c-text);
  font-variant-numeric: tabular-nums;
}

.fb-stat-label {
  font-size: 13px;
  color: var(--c-muted);
}

.fb-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 36px;
}

.fb-follow {
  position: relative;
}

.fb-follow::after {
  content: '';
  position: absolute;
  inset: -4px;
  border: 2px solid var(--c-fire);
  border-radius: var(--r-pill);
  opacity: 0;
  animation: fb-pulse 2.2s ease-out infinite;
  pointer-events: none;
}

@keyframes fb-pulse {
  0% {
    opacity: 0.7;
    transform: scale(1);
  }

  100% {
    opacity: 0;
    transform: scale(1.18);
  }
}

.fb-stage {
  position: absolute;
  top: 0;
  bottom: 0;
  right: 0;
  width: calc(860px * var(--f));
}

.fb-center {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 0;
  height: 0;
  scale: var(--f);
}

.fb-glow {
  position: absolute;
  left: -320px;
  top: -320px;
  width: 640px;
  height: 640px;
  border-radius: 50%;
  background: radial-gradient(
    closest-side,
    color-mix(in srgb, var(--c-fire) 38%, transparent),
    color-mix(in srgb, var(--c-fire) 12%, transparent) 55%,
    transparent
  );
  opacity: 0;
  pointer-events: none;
}

.fb-card {
  position: absolute;
  left: -95px;
  top: -169px;
  width: 190px;
  height: 338px;
  overflow: hidden;
  border: 1px solid var(--c-border-2);
  border-radius: 18px;
  background: var(--c-surface);
  box-shadow: 0 24px 48px color-mix(in srgb, var(--c-bg-deep) 70%, transparent);
}

.fb-card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.fb-card-views {
  position: absolute;
  left: 10px;
  bottom: 10px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: var(--r-pill);
  background: color-mix(in srgb, var(--c-bg-deep) 70%, transparent);
  font-family: var(--f-mono);
  font-size: 11px;
  font-weight: 500;
  color: var(--c-text);
}

.fb-card-views svg,
.fb-story-views svg {
  width: 10px;
  height: 10px;
}

.fb-phone {
  position: absolute;
  left: -150px;
  top: -310px;
  width: 300px;
  height: 620px;
  padding: 8px;
  border: 1px solid var(--c-border-3);
  border-radius: 40px;
  background: var(--c-bg-deep);
  box-shadow: 0 40px 80px color-mix(in srgb, var(--c-bg-deep) 80%, transparent);
  transform: translateY(240px) rotate(-8deg);
}

.fb-screen {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: 32px;
  background: var(--c-surface);
}

.fb-story-image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transform: scale(1.04);
  transition: opacity 0.35s ease;
}

.fb-story-image.is-active {
  opacity: 1;
}

.fb-story-shade {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(to bottom, color-mix(in srgb, var(--c-bg-deep) 55%, transparent), transparent 22%),
    linear-gradient(to top, color-mix(in srgb, var(--c-bg-deep) 80%, transparent), transparent 40%);
}

.fb-story-bars {
  position: absolute;
  top: 14px;
  left: 14px;
  right: 14px;
  display: flex;
  gap: 4px;
}

.fb-story-bar {
  flex: 1;
  height: 3px;
  overflow: hidden;
  border-radius: var(--r-pill);
  background: color-mix(in srgb, var(--c-text) 35%, transparent);
}

.fb-story-fill {
  display: block;
  width: 100%;
  height: 100%;
  background: var(--c-text);
  transform: scaleX(0);
  transform-origin: 0 50%;
}

.fb-story-author {
  position: absolute;
  top: 28px;
  left: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--c-text);
}

.fb-story-avatar {
  width: 30px;
  height: 30px;
  border: 2px solid var(--c-fire);
  border-radius: 50%;
  object-fit: cover;
}

.fb-story-meta {
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: 22px;
  display: grid;
  gap: 6px;
}

.fb-story-title {
  font-size: 16px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--c-text);
}

.fb-story-views {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: var(--f-mono);
  font-size: 12px;
  font-weight: 500;
  color: var(--c-text-2);
}

.fb-hearts {
  position: absolute;
  right: -26px;
  bottom: 90px;
  width: 40px;
  height: 260px;
  pointer-events: none;
}

.fb-heart {
  position: absolute;
  bottom: 0;
  left: calc(var(--i) * 5px);
  width: 26px;
  height: 26px;
  opacity: 0;
  animation: fb-heart 2.6s ease-out infinite;
  animation-delay: calc(var(--i) * 0.5s);
  animation-play-state: paused;
}

.is-live .fb-heart {
  animation-play-state: running;
}

.fb-heart-fire {
  fill: var(--c-fire);
}

.fb-heart-ember {
  fill: var(--c-ember);
}

.fb-heart-flame {
  fill: var(--c-flame);
}

@keyframes fb-heart {
  0% {
    opacity: 0;
    transform: translate(0, 0) scale(0.6);
  }

  15% {
    opacity: 1;
  }

  100% {
    opacity: 0;
    transform: translate(-14px, -240px) scale(1.1) rotate(-12deg);
  }
}

@media (max-width: 1079px) {
  .fb-copy {
    left: 40px;
    width: min(420px, 100cqw - 80px - 860px * var(--f));
  }

  .fb-stats {
    gap: 20px;
  }

  .fb-stat-value {
    font-size: 36px;
  }
}

@media (max-width: 767px) {
  .fb-pin {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: calc(var(--nav-h) + 20px) 16px 90px;
  }

  .fb-copy {
    display: contents;
  }

  .fb-eyebrow {
    font-size: 11px;
  }

  .fb-title {
    margin-top: 8px;
    font-size: 32px;
  }

  .fb-lead {
    margin-top: 8px;
    font-size: 14px;
    line-height: 1.45;
  }

  .fb-stage {
    position: relative;
    order: 1;
    flex: 1;
    min-height: 0;
    width: auto;
  }

  .fb-stats {
    order: 2;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    margin-top: 0;
    text-align: center;
  }

  .fb-stat-value {
    font-size: 26px;
  }

  .fb-stat-label {
    font-size: 11px;
  }

  .fb-actions {
    order: 3;
    margin-top: 0;
  }

  .fb-follow {
    width: 100%;
    min-height: 48px;
  }

  .fb-all {
    display: none;
  }

  .fb-glow {
    left: -200px;
    top: -200px;
    width: 400px;
    height: 400px;
  }

  .fb-card {
    left: -56px;
    top: -100px;
    width: 112px;
    height: 200px;
    border-radius: 12px;
  }

  .fb-card-views {
    left: 6px;
    bottom: 6px;
    padding: 2px 6px;
    font-size: 9px;
  }

  .fb-phone {
    left: -100px;
    top: -200px;
    width: 200px;
    height: 400px;
    padding: 6px;
    border-radius: 28px;
    transform: translateY(160px) rotate(-8deg);
  }

  .fb-screen {
    border-radius: 22px;
  }

  .fb-story-bars {
    top: 10px;
    left: 10px;
    right: 10px;
    gap: 3px;
  }

  .fb-story-bar {
    height: 2px;
  }

  .fb-story-author {
    top: 20px;
    left: 10px;
    gap: 6px;
    font-size: 10px;
  }

  .fb-story-avatar {
    width: 22px;
    height: 22px;
  }

  .fb-story-meta {
    left: 10px;
    right: 10px;
    bottom: 14px;
    gap: 4px;
  }

  .fb-story-title {
    font-size: 12px;
  }

  .fb-story-views {
    font-size: 10px;
  }

  .fb-hearts {
    right: -18px;
    bottom: 60px;
    height: 180px;
  }

  .fb-heart {
    width: 18px;
    height: 18px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .fb-pin {
    display: flex;
    align-items: center;
    gap: 40px;
    height: auto;
    padding: 120px 40px 80px 80px;
    container-type: inline-size;
  }

  .fb-copy {
    position: static;
    flex: none;
    translate: none;
    width: min(470px, 40cqw);
  }

  .fb-head,
  .fb-stats,
  .fb-actions,
  .fb-glow {
    opacity: 1;
  }

  .fb-stage {
    position: relative;
    flex: 1;
    height: 760px;
    width: auto;
  }

  .fb-card {
    transform: translate(var(--dx), var(--dy)) rotate(var(--rot));
  }

  .fb-phone {
    transform: none;
  }

  .fb-hearts {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) and (max-width: 767px) {
  .fb-pin {
    flex-direction: column;
    align-items: stretch;
    gap: 16px;
    padding: calc(var(--nav-h) + 20px) 16px 40px;
  }

  .fb-stage {
    flex: none;
    height: 460px;
  }

  .fb-card {
    transform: translate(var(--mdx), var(--mdy)) rotate(var(--mrot));
  }
}
</style>
