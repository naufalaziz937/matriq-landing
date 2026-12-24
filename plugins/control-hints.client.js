import '~/assets/css/controls.css'

export default defineNuxtPlugin(() => {
  const tip = document.createElement('div')
  tip.id = 'matriq-control-hint'
  tip.role = 'tooltip'
  let owner, description
  function hide() {
    if (!owner) return
    if (description) owner.setAttribute('aria-describedby', description)
    else owner.removeAttribute('aria-describedby')
    tip.remove()
    owner = null
  }
  function show(event) {
    const target = event.target.closest?.('[data-tip]')
    if (!target?.dataset.tip || owner === target) return
    hide()
    owner = target
    description = target.getAttribute('aria-describedby')
    target.setAttribute('aria-describedby', [description, tip.id].filter(Boolean).join(' '))
    tip.textContent = target.dataset.tip
    document.body.append(tip)
    const box = target.getBoundingClientRect()
    tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, box.left)) + 'px'
    tip.style.top = (box.top > tip.offsetHeight + 10 ? box.top - tip.offsetHeight - 6 : box.bottom + 6) + 'px'
  }
  function leave(event) {
    if (!owner?.contains(event.relatedTarget)) hide()
  }
  document.addEventListener('pointerover', show)
  document.addEventListener('focusin', show)
  document.addEventListener('focusout', leave)
  document.addEventListener('pointerout', leave)
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide() })
  document.addEventListener('scroll', hide, true)
})
