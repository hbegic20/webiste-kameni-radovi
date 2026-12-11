<script setup lang="ts">
import { FACEBOOK_URL } from '~/utils/contact'

const { t } = useI18n()
const year = new Date().getFullYear()
</script>

<template>
  <footer class="site-footer">
    <p class="site-footer-rights">
      © {{ year }} {{ t('footer.rights') }}
    </p>
    <a
      class="site-footer-link"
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
      Facebook
    </a>
  </footer>
</template>

<style scoped>
.site-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px 32px;
  flex-wrap: wrap;
  padding: 32px 60px;
  border-top: 1px solid var(--c-border);
  background: var(--c-bg-deep);
}

.site-footer-rights {
  font-size: 14px;
  color: var(--c-muted);
}

.site-footer-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  font-size: 14px;
  font-weight: 600;
  color: var(--c-text-2);
  transition: color 0.2s;
}

.site-footer-link:hover {
  color: var(--c-fire);
}

@media (max-width: 1079px) {
  .site-footer {
    padding-inline: 40px;
  }
}

@media (max-width: 767px) {
  .site-footer {
    flex-direction: column;
    align-items: flex-start;
    padding: 28px 16px calc(100px + env(safe-area-inset-bottom, 0px));
  }
}
</style>
