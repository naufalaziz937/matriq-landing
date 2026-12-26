import type { Stage } from '~/utils/funnel'

// No account identifiers or URL parameters.
export function recordStage(stage: Stage) {
  if (import.meta.client) window.dispatchEvent(new CustomEvent('matriq-stage', { detail: stage }))
}
