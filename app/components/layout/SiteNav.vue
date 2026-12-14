<script setup lang="ts">
import { PHONE_DISPLAY, PHONE_HREF } from '~/utils/contact'

const { t, locale, locales } = useI18n()
const switchLocalePath = useSwitchLocalePath()

const languages = computed(() => locales.value.map(l => ({
  code: l.code,
  name: l.name ?? l.code,
  language: l.language ?? l.code,
  to: switchLocalePath(l.code),
  current: l.code === locale.value,
})))
</script>

<template>
  <header class="site-nav">
    <div class="site-nav-bar">
      <a
        class="site-nav-brand"
        href="#pocetna"
        :aria-label="t('nav.home')"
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

.site-nav-lang {
  display: flex;
  flex: none;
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

@media (max-width: 1079px) {
  .site-nav-bar {
    gap: 16px;
    padding: 0 40px;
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

  .site-nav-lang {
    margin-right: -6px;
  }

  .site-nav-lang a {
    min-width: 30px;
  }
}
</style>

@media (max-width: 359px) {
  .site-nav-bar {
    gap: 8px;
  }

  .site-nav-brand {
    gap: 8px;
  }

  .site-nav-wordmark {
    font-size: 16px;
  }

  .site-nav-lang a {
    min-width: 26px;
  }
}
