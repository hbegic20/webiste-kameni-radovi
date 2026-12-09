<script setup lang="ts">
import { PHONE_DISPLAY, PHONE_HREF, VIBER_HREF } from '~/utils/contact'

const { t } = useI18n()
</script>

<template>
  <nav
    class="call-bar"
    :aria-label="t('callBar.label')"
  >
    <a
      class="call-bar-phone"
      :href="PHONE_HREF"
    >
      <svg
        width="20"
        height="20"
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
      <span class="visually-hidden">{{ t('hero.call') }}</span>
      {{ PHONE_DISPLAY }}
    </a>
    <a
      class="call-bar-viber"
      :href="VIBER_HREF"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5z" />
        <path d="M9.5 8.5c.4 2.4 1.9 4.6 4.5 5.5" />
      </svg>
      Viber
    </a>
  </nav>
</template>

<style scoped>
.call-bar {
  display: none;
}

@media (max-width: 767px) {
  .call-bar {
    position: fixed;
    left: 12px;
    right: 12px;
    bottom: calc(12px + env(safe-area-inset-bottom, 0px));
    z-index: 90;
    display: flex;
    gap: 8px;
    padding: 6px;
    border: 1px solid var(--c-border-2);
    border-radius: var(--r-pill);
    background: color-mix(in srgb, var(--c-bg) 92%, transparent);
    box-shadow: 0 12px 32px color-mix(in srgb, var(--c-bg-deep) 70%, transparent);
  }

  .call-bar a {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 52px;
    border-radius: var(--r-pill);
    font-size: 16px;
    font-weight: 700;
    white-space: nowrap;
  }

  .call-bar-phone {
    flex: 1.5;
    background: var(--c-fire);
    color: var(--c-bg);
  }

  .call-bar-viber {
    flex: 1;
    border: 1.5px solid var(--c-border-3);
    color: var(--c-text);
  }
}
</style>
