const siteUrl = process.env.NUXT_PUBLIC_SITE_URL || 'https://kameniradovibegic.ba'

export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/image',
    '@nuxtjs/google-fonts',
    '@nuxtjs/i18n',
    '@nuxtjs/sitemap',
  ],

  components: [{ path: '~/components', pathPrefix: false }],

  devtools: { enabled: true },

  css: ['lenis/dist/lenis.css', '~/assets/css/tokens.css', '~/assets/css/base.css'],

  site: {
    url: siteUrl,
    name: 'Kameni Radovi Begić',
  },

  compatibilityDate: '2025-07-15',

  nitro: {
    prerender: {
      routes: ['/', '/de', '/en'],
      crawlLinks: true,
    },
  },

  typescript: {
    strict: true,
  },

  eslint: {
    config: {
      stylistic: true,
    },
  },

  googleFonts: {
    families: {
      'Anton': [400],
      'Inter': [400, 500, 600, 700],
      'JetBrains Mono': [500],
    },
    subsets: ['latin', 'latin-ext'],
    display: 'swap',
    download: true,
    inject: true,
  },

  i18n: {
    baseUrl: siteUrl,
    strategy: 'prefix_except_default',
    defaultLocale: 'bs',
    locales: [
      { code: 'bs', language: 'bs-BA', name: 'Bosanski', file: 'bs.json' },
      { code: 'de', language: 'de-DE', name: 'Deutsch', file: 'de.json' },
      { code: 'en', language: 'en-US', name: 'English', file: 'en.json' },
    ],
    bundle: {
      dropMessageCompiler: true,
    },
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'i18n_redirected',
      redirectOn: 'root',
    },
  },

  image: {
    provider: 'ipx',
    format: ['avif', 'webp'],
    quality: 90,
  },
})
