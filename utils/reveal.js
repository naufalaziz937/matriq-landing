// No hidden starting state. Delayed scripts and unsupported browsers leave content fully usable.
const excluded = '[data-focus-session],dialog,[aria-modal=true],.strict-view,.reel,.mq-bones,.app-select,.reference-overlay,.scratch'
const variants = [
  ['heading','h1'],
  ['rise','.about-reveal,.analytics-panel,.learning-page>section,.mq>section.sheet']
]
const selector = ['[data-reveal]',...variants.map(([,s])=>s)].join(',')
export function revealVisit() {
  if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const seen = new WeakSet()
  const observer = new IntersectionObserver(entries => {
    for (const {target,isIntersecting,boundingClientRect} of entries) {
      if (!isIntersecting) continue
      observer.unobserve(target)
      // Never rewind an already painted panel during a rapid scroll.
      if (boundingClientRect.top < innerHeight - 40 || target.matches(':focus-within,:hover')) continue
      animate(target,'rise')
    }
  },{rootMargin:'0px 0px 48px 0px'})
  let heading=false
  function animate(el,effect){
    if(!el.isConnected || el.closest(excluded))return
    el.dataset.enter=effect
    const finish=()=>{delete el.dataset.enter}
    el.addEventListener('animationend',finish,{once:true})
    setTimeout(finish,420)
  }
  function consider(el) {
    if (seen.has(el) || !el.closest('main') || el.closest(excluded)) return
    seen.add(el)
    if(el.matches('h1')){
      if(!heading && scrollY<10) animate(el,'heading')
      heading=true
      return
    }
    if(el.parentElement.closest(selector)||el.matches('button,a,.card-hover-lift')||el.closest('.mq-bones'))return
    if(el.getBoundingClientRect().top>=innerHeight)observer.observe(el)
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
  const deadline = setTimeout(freeze,4000)
  function interact(e) {
    if (e.target.closest?.('main') && e.target.closest('a,button,input,textarea,select,[contenteditable],summary')) {freeze();observer.disconnect()}
  }
  for (const type of ['click','input','change']) root.addEventListener(type,interact,{capture:true,signal:events.signal})
  return () => { freeze(); observer.disconnect() }
}
