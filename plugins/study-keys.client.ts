export default defineNuxtPlugin(() => {
  const enabled = useState('study-keys', () => true)
  const key = 'matriq-study-keys'
  try { enabled.value = localStorage.getItem(key) !== 'off' } catch { /* session only */ }
  watch(enabled, (value,previous) => {
    const preference = value ? 'on' : 'off'
    document.documentElement.dataset.studyKeys = preference
    if (previous !== undefined) {
      try { localStorage.setItem(key, preference) } catch { /* session only */ }
    }
  }, { immediate:true })
  window.addEventListener('storage', e => {
    if (e.key === key || !e.key) enabled.value = e.newValue !== 'off'
  })
})
