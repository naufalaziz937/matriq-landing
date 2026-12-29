/// <reference types="node" />
import { copyFile, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { rustDeployment } from './utils/rustDeployment.mjs'
const rustBranchPreview = rustDeployment(process.env.VERCEL_ENV, process.env.VERCEL_GIT_COMMIT_REF)

export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  srcDir: '.',
  devtools: { enabled: false },
  hooks: {
    async 'nitro:build:public-assets'(nitro) {
      await copyFile(join(process.cwd(), 'node_modules/web-vitals/dist/web-vitals.js'), join(nitro.options.output.publicDir,'matriq-vitals.js'))
      // Stamp the deployed copy before Nitro computes its asset metadata.
      const file = join(nitro.options.output.publicDir, 'sw.js')
      const source = await readFile(file, 'utf8')
      await writeFile(file, source.replace('__BUILD_ID__', randomUUID()))
    }
  },

  modules: [
    '@nuxtjs/tailwindcss',
    "@pinia/nuxt",
  ],

  app: {
    head: {
      script: [{ innerHTML: `(()=>{let p;try{p=localStorage.getItem('matriq-theme')}catch{}document.documentElement.dataset.theme=p==='dark'||(p!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light'})()` }],
      title: 'MatrIQ - Dashboard Belajar UTBK',
      htmlAttrs: {
        lang: 'id-ID'
      },
      meta: [
        { name: 'robots', content: 'noindex, noarchive' },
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
        { rel: 'preload', href: '/fonts/plus-jakarta-sans-latin.woff2', as: 'font', type: 'font/woff2', crossorigin: 'anonymous' }
      ]
    }
  },

  css: ['~/assets/css/main.css', '~/assets/css/learning.css','~/assets/css/community.css','~/assets/css/system.css','~/assets/css/motion.css','~/assets/css/cursor.css'],

  runtimeConfig: {
    rustPreview: false,
    googleSiteVerification: '',
    bingSiteVerification: '',
    public: {
      searchProduction: process.env.VERCEL_ENV === 'production' && process.env.VERCEL_GIT_COMMIT_REF === 'main',
      rustBranchPreview,
      apiBase: rustBranchPreview ? '/api' : 'http://localhost:8001/api',
      supportWhatsapp: '',
      supportInstagram: ''
    }
  }
})
