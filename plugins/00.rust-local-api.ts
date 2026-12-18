export default defineNuxtPlugin({
  name: 'express-api',
  enforce: 'pre',
  setup() {
    // Nitro can override the build-time value from an inherited environment.
    const { apiBase } = useRuntimeConfig().public
    if (apiBase !== 'http://localhost:8000/api' && apiBase !== 'https://matriq-api.onrender.com/api') {
      throw createError({ statusCode: 503, statusMessage: 'Expected Matriq Express API' })
    }
  },
})
