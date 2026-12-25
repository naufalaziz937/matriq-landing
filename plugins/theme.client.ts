type Mode = 'light' | 'dark' | 'system'
export default defineNuxtPlugin(() => {
  const media = matchMedia('(prefers-color-scheme: dark)')
  const key = 'matriq-theme'
  function read(): Mode {
    try {
      const value = localStorage.getItem(key)
      if (value === 'light' || value === 'dark') return value
    } catch { /* storage disabled */ }
    return 'system'
  }
  const mode = ref<Mode>(read())
  function apply() {
    const dark = mode.value === 'dark' || (mode.value === 'system' && media.matches)
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#101a30' : '#1548a0')
  }
  function choose(value: Mode) {
    mode.value = value
    try { localStorage.setItem(key, value) } catch { /* in-memory preference */ }
    apply()
  }
  media.addEventListener('change', apply)
  window.addEventListener('storage', e => {
    if (e.key === key || !e.key) { mode.value = read(); apply() }
  })
  apply()
  return { provide: { themeChoice: reactive({mode, choose}) } }
})
