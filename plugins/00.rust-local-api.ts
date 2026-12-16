export default defineNuxtPlugin({
  name: 'rust-local-api',
  enforce: 'pre',
  setup() {
    // Nitro can override the build-time value from an inherited environment.
    if (useRuntimeConfig().public.apiBase !== 'http://localhost:8001/api') {
      throw createError({ statusCode: 503, statusMessage: 'Expected local Matriq Rust API' })
    }
  },
})
