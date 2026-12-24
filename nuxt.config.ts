/// <reference types="node" />
const rustBranchPreview = process.env.VERCEL_ENV === "preview" && process.env.VERCEL_GIT_COMMIT_REF === "dev-rust"

export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  srcDir: '.',
  devtools: { enabled: false },

  modules: [
    '@nuxtjs/tailwindcss',
    "@pinia/nuxt",
  ],

  app: {
    head: {
      title: 'MatrIQ - Dashboard Belajar UTBK',
      htmlAttrs: {
        lang: 'id'
      },
      meta: [
        { name: 'theme-color', content: '#1548a0' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-title', content: 'MatrIQ' },
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'MatrIQ - Platform Belajar dan Dashboard Simulasi UTBK Modern, Cerdas, dan Menyenangkan' }
      ],
      link: [
        { rel: 'manifest', href: '/manifest.webmanifest' },
        { rel: 'apple-touch-icon', href: '/icon-192.png' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Caveat:wght@600;700&display=swap'
        }
      ]
    }
  },

  css: ['~/assets/css/main.css', '~/assets/css/learning.css'],

  runtimeConfig: {
    rustPreview: false,
    public: {
      rustBranchPreview,
      apiBase: rustBranchPreview ? '/api' : 'http://localhost:8001/api',
      supportWhatsapp: '',
      supportInstagram: ''
    }
  }
})
