<script setup lang="ts">
import { PHONE_DISPLAY, PHONE_HREF } from '~/utils/contact'

const COMPACT_QUERY = '(max-width: 1079px)'

const { t, locale, locales } = useI18n()
const switchLocalePath = useSwitchLocalePath()
const { stop: stopScroll, start: startScroll, lenis } = useLenis()

const links = computed(() => [
  { id: 'usluge', label: t('nav.services') },
  { id: 'radovi', label: t('nav.work') },
  { id: 'proces', label: t('nav.process') },
  { id: 'kontakt', label: t('nav.contact') },
])

const languages = computed(() => locales.value.map(l => ({
  code: l.code,
  name: l.name ?? l.code,
  language: l.language ?? l.code,
  to: switchLocalePath(l.code),
  current: l.code === locale.value,
})))

const open = ref(false)
const menuButton = ref<HTMLButtonElement | null>(null)
const sheet = ref<HTMLElement | null>(null)

let compactQuery: MediaQueryList | undefined

function lockScroll(locked: boolean) {
  if (lenis.value) {
    if (locked) stopScroll()
    else startScroll()
    return
  }
  document.documentElement.style.overflow = locked ? 'hidden' : ''
}

function setOpen(value: boolean, restoreFocus = false) {
  if (open.value === value) return
  open.value = value
  lockScroll(value)
  if (value) {
    nextTick(() => sheet.value?.querySelector<HTMLElement>('a')?.focus())
  }
  else if (restoreFocus) {
    menuButton.value?.focus()
  }
}

function focusables(): HTMLElement[] {
  const inSheet = Array.from(sheet.value?.querySelectorAll<HTMLElement>('a[href], button') ?? [])
  return menuButton.value ? [menuButton.value, ...inSheet] : inSheet
}

function onKeydown(event: KeyboardEvent) {
  if (!open.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    setOpen(false, true)
    return
  }
  if (event.key !== 'Tab') return
  const items = focusables()
  const first = items[0]
  const last = items[items.length - 1]
  if (!first || !last) return
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  }
  else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

function onCompactChange(event: MediaQueryListEvent) {
  if (!event.matches) setOpen(false)
}

onMounted(() => {
  compactQuery = window.matchMedia(COMPACT_QUERY)
  compactQuery.addEventListener('change', onCompactChange)
})

onBeforeUnmount(() => {
  compactQuery?.removeEventListener('change', onCompactChange)
  if (open.value) lockScroll(false)
})
</script>

<template>
  <header
    class="site-nav"
    :class="{ 'is-open': open }"
    @keydown="onKeydown"
  >
    <div class="site-nav-bar">
      <a
        class="site-nav-brand"
        href="#pocetna"
        :aria-label="t('nav.home')"
        @click="setOpen(false)"
      >
        <svg
          class="site-nav-mark"
          viewBox="0 0 40 40"
          aria-hidden="true"
        >
          <path
            class="site-nav-flame"
            d="M20 2c1 3.5 5 5.5 5 9.5a5 5 0 0 1-10 0c0-2.2 1.2-3.6 2.3-4.8.3 1.6 1.2 2.6 2.2 2.8C19.2 7 19 4.5 20 2z"
          />
          <path
            class="site-nav-ember"
            d="M20 9.5c.9 1.3 2.2 2.2 2.2 3.6a2.2 2.2 0 0 1-4.4 0c0-1.2 1-2.2 2.2-3.6z"
          />
          <path
            class="site-nav-stone"
            d="M12 20.5c0-1.4 1.1-2.5 2.5-2.5h11c1.4 0 2.5 1.1 2.5 2.5v3c0 1.4-1.1 2.5-2.5 2.5h-11c-1.4 0-2.5-1.1-2.5-2.5z"
          />
          <path
            class="site-nav-stone"
            d="M5 29.5c0-1.4 1.1-2.5 2.5-2.5h9c1.4 0 2.5 1.1 2.5 2.5v4c0 1.4-1.1 2.5-2.5 2.5h-9C6.1 36 5 34.9 5 33.5z"
          />
          <path
            class="site-nav-stone"
            d="M21 29.5c0-1.4 1.1-2.5 2.5-2.5h9c1.4 0 2.5 1.1 2.5 2.5v4c0 1.4-1.1 2.5-2.5 2.5h-9c-1.4 0-2.5-1.1-2.5-2.5z"
          />
        </svg>
        <span
          class="site-nav-wordmark"
          aria-hidden="true"
        >Kameni Radovi <span class="site-nav-fire">Begić</span></span>
      </a>

      <nav
        class="site-nav-links"
        :aria-label="t('nav.label')"
      >
        <ul>
          <li
            v-for="link in links"
            :key="link.id"
          >
            <a :href="`#${link.id}`">{{ link.label }}</a>
          </li>
        </ul>
      </nav>

      <ul
        class="site-nav-lang"
        :aria-label="t('nav.language')"
      >
        <li
          v-for="lang in languages"
          :key="lang.code"
        >
          <NuxtLink
            :to="lang.to"
            :lang="lang.language"
            :hreflang="lang.language"
            :aria-current="lang.current ? 'true' : undefined"
          >
            {{ lang.code.toUpperCase() }}<span class="visually-hidden"> {{ lang.name }}</span>
          </NuxtLink>
        </li>
      </ul>

      <a
        class="site-nav-phone"
        :href="PHONE_HREF"
      >
        <svg
          width="16"
          height="16"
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
        {{ PHONE_DISPLAY }}
      </a>

      <button
        ref="menuButton"
        type="button"
        class="site-nav-menu"
        aria-controls="site-nav-sheet"
        :aria-expanded="open ? 'true' : 'false'"
        @click="setOpen(!open)"
      >
        <span class="visually-hidden">{{ open ? t('nav.close') : t('nav.menu') }}</span>
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path
            v-if="open"
            d="M6 6l12 12M18 6L6 18"
          />
          <path
            v-else
            d="M4 8h16M4 16h16"
          />
        </svg>
      </button>
    </div>

    <div
      id="site-nav-sheet"
      ref="sheet"
      class="site-nav-sheet"
      :inert="!open"
    >
      <nav :aria-label="t('nav.label')">
        <ul class="site-nav-sheet-links">
          <li
            v-for="link in links"
            :key="link.id"
          >
            <a
              :href="`#${link.id}`"
              @click="setOpen(false)"
            >{{ link.label }}</a>
          </li>
        </ul>
      </nav>
      <ul
        class="site-nav-lang site-nav-sheet-lang"
        :aria-label="t('nav.language')"
      >
        <li
          v-for="lang in languages"
          :key="lang.code"
        >
          <NuxtLink
            :to="lang.to"
            :lang="lang.language"
            :hreflang="lang.language"
            :aria-current="lang.current ? 'true' : undefined"
            @click="setOpen(false)"
          >
            {{ lang.code.toUpperCase() }}<span class="visually-hidden"> {{ lang.name }}</span>
          </NuxtLink>
        </li>
      </ul>
    </div>
  </header>
</template>

<style scoped>
.site-nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
}

.site-nav-bar {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 32px;
  height: var(--nav-h);
  padding: 0 60px;
  background: color-mix(in srgb, var(--c-bg) 92%, transparent);
  border-bottom: 1px solid var(--c-border);
}

.site-nav-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  margin-right: auto;
}

.site-nav-mark {
  width: 36px;
  height: 36px;
  flex: none;
}

.site-nav-flame {
  fill: var(--c-fire);
}

.site-nav-ember {
  fill: var(--c-ember);
}

.site-nav-stone {
  fill: var(--c-muted);
}

.site-nav-wordmark {
  font-family: var(--f-display);
  font-size: 22px;
  line-height: 1;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  white-space: nowrap;
  color: var(--c-text);
}

.site-nav-fire {
  color: var(--c-fire);
}

.site-nav-links ul {
  display: flex;
  gap: 32px;
}

.site-nav-links a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  font-size: 15px;
  font-weight: 500;
  color: var(--c-text-2);
  transition: color 0.2s;
}

.site-nav-links a:hover {
  color: var(--c-text);
}

.site-nav-lang {
  display: flex;
  align-items: center;
  font-family: var(--f-mono);
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.08em;
}

.site-nav-lang li + li::before {
  content: '·';
  padding: 0 2px;
  color: var(--c-dim);
}

.site-nav-lang a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 32px;
  min-height: 44px;
  color: var(--c-faint);
  transition: color 0.2s;
}

.site-nav-lang a:hover {
  color: var(--c-text);
}

.site-nav-lang a[aria-current='true'] {
  color: var(--c-fire);
}

.site-nav-phone {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 20px;
  border: 1.5px solid var(--c-border-3);
  border-radius: var(--r-pill);
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
  color: var(--c-text);
  transition: border-color 0.2s;
}

.site-nav-phone svg {
  color: var(--c-fire);
}

.site-nav-phone:hover {
  border-color: var(--c-fire);
}

.site-nav-menu {
  display: none;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  margin-right: -10px;
  color: var(--c-text);
}

.site-nav-sheet {
  display: none;
}

@media (max-width: 1079px) {
  .site-nav-bar {
    gap: 16px;
    padding: 0 40px;
  }

  .site-nav-bar > .site-nav-links,
  .site-nav-bar > .site-nav-lang {
    display: none;
  }

  .site-nav-menu {
    display: inline-flex;
  }

  .site-nav-sheet {
    position: fixed;
    top: var(--nav-h);
    left: 0;
    right: 0;
    bottom: 0;
    display: flex;
    flex-direction: column;
    gap: 40px;
    padding: 32px 40px 120px;
    overflow-y: auto;
    background: var(--c-bg);
    opacity: 0;
    visibility: hidden;
    transform: translateY(-12px);
    transition: opacity 0.25s ease, transform 0.25s ease, visibility 0s linear 0.25s;
  }

  .is-open .site-nav-sheet {
    opacity: 1;
    visibility: visible;
    transform: none;
    transition: opacity 0.25s ease, transform 0.25s ease, visibility 0s;
  }

  .site-nav-sheet-links li {
    border-bottom: 1px solid var(--c-border);
  }

  .site-nav-sheet-links a {
    display: flex;
    align-items: center;
    min-height: 72px;
    font-family: var(--f-display);
    font-size: 40px;
    line-height: 1;
    text-transform: uppercase;
    color: var(--c-text);
  }

  .site-nav-sheet-links a:hover {
    color: var(--c-fire);
  }

  .site-nav-sheet-lang {
    font-size: 15px;
  }

  .site-nav-sheet-lang a {
    min-width: 48px;
    min-height: 48px;
  }
}

@media (max-width: 767px) {
  .site-nav-bar {
    padding: 0 16px;
  }

  .site-nav-mark {
    width: 30px;
    height: 30px;
  }

  .site-nav-wordmark {
    font-size: 18px;
  }

  .site-nav-phone {
    display: none;
  }

  .site-nav-sheet {
    padding: 24px 16px 120px;
  }

  .site-nav-sheet-links a {
    min-height: 64px;
    font-size: 34px;
  }
}
</style>
