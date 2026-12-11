<script setup lang="ts">
import { BUSINESS_NAME, FACEBOOK_URL, GEO_PLACEHOLDER, PHONE_E164, POSTAL_ADDRESS } from '~/utils/contact'

const { t } = useI18n()
const localePath = useLocalePath()
const site = useSiteConfig()

const base = computed(() => String(site.url ?? '').replace(/\/$/, ''))
const pageUrl = computed(() => `${base.value}${localePath('/') === '/' ? '' : localePath('/')}`)
const ogImage = computed(() => `${base.value}/og-image.jpg`)

useSeoMeta({
  title: () => t('seo.title'),
  description: () => t('seo.description'),
  ogTitle: () => t('seo.title'),
  ogDescription: () => t('seo.description'),
  ogType: 'website',
  ogSiteName: BUSINESS_NAME,
  ogImage: () => ogImage.value,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: () => t('seo.ogImageAlt'),
  twitterCard: 'summary_large_image',
  twitterTitle: () => t('seo.title'),
  twitterDescription: () => t('seo.description'),
  twitterImage: () => ogImage.value,
})

useHead(() => ({
  script: [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'HomeAndConstructionBusiness',
      'name': BUSINESS_NAME,
      'description': t('seo.description'),
      'url': pageUrl.value,
      'telephone': PHONE_E164,
      'image': `${base.value}/images/kapija.jpg`,
      'address': { '@type': 'PostalAddress', ...POSTAL_ADDRESS },
      'geo': { '@type': 'GeoCoordinates', ...GEO_PLACEHOLDER },
      'areaServed': 'Bugojno',
      'sameAs': [FACEBOOK_URL],
    }),
  }],
}))
</script>

<template>
  <main>
    <HeroGate />
    <ServicesSlabs />
    <WorkGrill />
    <ProcessSteps />
    <FacebookReels />
    <ContactMap />
  </main>
</template>
