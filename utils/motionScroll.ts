export function motionScroll(): ScrollBehavior {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.querySelector('[data-focus-session], .strict-view') ? 'instant' : 'smooth'
}

export function scrollToContent(element?: HTMLElement | null, block: ScrollLogicalPosition = 'start', focus = false) {
  if (!element) return
  if (focus) element.focus({preventScroll:true})
  element.scrollIntoView({block,inline:'nearest',behavior:motionScroll()})
}
