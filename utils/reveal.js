// No hidden starting state. Delayed scripts and unsupported browsers leave content fully usable.
const excluded = '[data-focus-session],dialog,[aria-modal=true],.strict-view,.reel,.mq-bones,.app-select,.reference-overlay,.scratch'
const variants = [
  ['heading', 'h1'],
  ['pop', '.learning-hero img,.about-mascot,.entry-page main img[src*="/mascot/"],.kilat .banner img,.mq article img[src*="/mascot/"]'],
  ['scale', '.card-hover-lift,dl>.learning-card,.shelf>article,.results article,.about-tech,.podium>*,[aria-label="Ringkasan kontribusi"] article'],
  ['rise', '.learning-card:not(.learning-hero),.about-reveal:not(:first-child),.analytics-panel,.mq .sheet,.exam article,.entry-page main>div:has(form),.admin-content section.rounded-3xl,.member-ui section.rounded-3xl'],
  ['fade', '.faq-page article,.mq .row,.admin-content tbody,.member-ui tbody,.about-card']
]
const selector = ['[data-reveal]',...variants.map(([,s])=>s)].join(',')
export function revealVisit() {
  if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const seen = new WeakSet()
  const observer = new IntersectionObserver(entries => {
    const groups = new Map()
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting) continue
      observer.unobserve(target)
      if (!target.isConnected || target.closest(excluded) || target.matches(':focus-within')) continue
      const effect = target.dataset.reveal || variants.find(([,s])=>target.matches(s))?.[0]
      if (!effect) continue
      const parent = target.parentElement
      const index = groups.get(parent) || 0
      groups.set(parent,index+1)
      target.style.setProperty('--mq-order',String(Math.min(index,3)))
      target.dataset.enter = effect
      function finish(event) {
        if (event.target !== target || !event.animationName.startsWith('mq-')) return
        target.removeEventListener('animationend',finish)
        target.removeEventListener('animationcancel',finish)
        delete target.dataset.enter
        target.style.removeProperty('--mq-order')
      }
      target.addEventListener('animationend',finish)
      target.addEventListener('animationcancel',finish)
    }
  },{threshold:0})
  function consider(el) {
    if (seen.has(el) || !el.closest('main') || el.closest(excluded)) return
    // Avoid nested transforms, especially around controls and fixed overlays.
    if (el.parentElement.closest(selector) && !el.matches('h1,img,[data-reveal],.about-card')) return
    seen.add(el)
    observer.observe(el)
  }
  function collect(root) {
    if (!(root instanceof HTMLElement) || root.closest(excluded)) return
    if (root.matches(selector)) consider(root)
    root.querySelectorAll(selector).forEach(consider)
  }
  const root = document.querySelector('#__nuxt')
  if (!root) return
  collect(root)
  const updates = new MutationObserver(records=>{
    for (const record of records) {
      for (const item of record.removedNodes) {
        if (!(item instanceof HTMLElement)) continue
        observer.unobserve(item)
        item.querySelectorAll(selector).forEach(el=>observer.unobserve(el))
      }
      for (const item of record.addedNodes) collect(item)
    }
  })
  updates.observe(root,{childList:true,subtree:true})
  // Newly fetched rows after a search, filter or page change should appear immediately.
  const events = new AbortController()
  function freeze() {
    updates.disconnect()
    events.abort()
    clearTimeout(deadline)
  }
  const deadline = setTimeout(freeze,15000)
  function interact(e) {
    if (e.target.closest?.('main') && e.target.closest('a,button,input,textarea,select,[contenteditable],summary')) freeze()
  }
  for (const type of ['click','input','change']) root.addEventListener(type,interact,{capture:true,signal:events.signal})
  return () => { freeze(); observer.disconnect() }
}
