export default defineNuxtPlugin({
  name: 'rust-local-api',
  enforce: 'pre',
  setup() {
    // Nitro can override the build-time value from an inherited environment.
    const config = useRuntimeConfig().public
    // Vercel may inject the Express base from shared project settings.
    if (config.rustBranchPreview) config.apiBase = '/api'
    const { apiBase } = config
    if (apiBase !== 'http://localhost:8001/api' && apiBase !== '/api') {
      throw createError({ statusCode: 503, statusMessage: 'Unexpected Matriq API destination' })
    }
  },
})
