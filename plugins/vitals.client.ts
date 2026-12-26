import { stages, type Stage } from '~/utils/funnel'
import { onCLS, onINP, onLCP, type Metric } from 'web-vitals'

export default defineNuxtPlugin((app) => {
  if (!useRuntimeConfig().public.rustBranchPreview || !['matriq-rust.vercel.app','matriqedu.vercel.app'].includes(location.hostname)
    || navigator.doNotTrack === '1') return

  const mark = (stage: Stage) => {
    if (!stages.includes(stage)) return
    void fetch('/metrics', {
      method: 'POST', headers: { 'X-Matriq-Stage': stage },
      keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer'
    }).catch(() => {})
  }
  window.addEventListener('matriq-stage', e => mark((e as CustomEvent<Stage>).detail))
  app.hook('page:finish', () => {
    const path = location.pathname.slice(1)
    if (['login','register','dashboard','quiz','practice'].includes(path)) mark(path as Stage)
  })

  // One sample per document, including metrics finalized when the tab is hidden.
  const report = ({ name, value }: Metric) => {
    const rounded = name === 'CLS' ? value.toFixed(4) : Math.round(value).toString()
    void fetch('/metrics', {
      method: 'POST',
      headers: { 'X-Web-Vital': name + '=' + rounded },
      keepalive: true,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    }).catch(() => {})
  }
  onLCP(report)
  onCLS(report)
  onINP(report)
})
