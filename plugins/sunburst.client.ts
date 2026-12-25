export default defineNuxtPlugin(() => {
  const enabled = useState('sunburst', () => true)
  try { enabled.value = localStorage.getItem('matriq.cursor') !== 'system' } catch {}
  watch(enabled, value => {
    const mode = value ? 'sunburst' : 'system'
    document.documentElement.dataset.cursor = mode
    try { localStorage.setItem('matriq.cursor', mode) } catch {}
  }, { immediate: true })
})
