import { onCLS, onINP, onLCP, type Metric } from 'web-vitals'

export default defineNuxtPlugin(() => {
  if (!useRuntimeConfig().public.rustBranchPreview || location.hostname !== 'matriq-rust.vercel.app'
    || navigator.doNotTrack === '1') return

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
