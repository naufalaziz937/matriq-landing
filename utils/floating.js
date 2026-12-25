// The popover top layer escapes overflow containers without changing DOM/Tab order.
export function placeFloating(trigger, panel, { width, end=false, maxHeight=360, dismiss }) {
  const lifetime=new AbortController()
  const signal=lifetime.signal
  const viewport=window.visualViewport
  let frame=0
  function place() {
    frame=0
    const rect=trigger.getBoundingClientRect()
    const top=viewport?.offsetTop || 0
    const left=viewport?.offsetLeft || 0
    const right=left+(viewport?.width || document.documentElement.clientWidth)
    const bottom=top+(viewport?.height || document.documentElement.clientHeight)
    if (!rect.width || rect.bottom<=top || rect.top>=bottom || rect.right<=left || rect.left>=right) {
      dismiss()
      return
    }
    const spaceAbove=rect.top-top-18
    const spaceBelow=bottom-rect.bottom-18
    const above=spaceBelow<Math.min(260,maxHeight) && spaceAbove>spaceBelow
    const w=Math.min(right-left-24,width || Math.max(rect.width,192))
    const x=end ? rect.right-w : rect.left
    panel.dataset.side=above?'above':'below'
    Object.assign(panel.style,{
      width:w+'px',
      maxHeight:Math.max(0,Math.min(maxHeight,above?spaceAbove:spaceBelow))+'px',
      left:Math.max(left+12,Math.min(x,right-w-12))+'px',
      top:(above ? rect.top-6 : rect.bottom+6)+'px',
      transform:above ? 'translateY(-100%)' : ''
    })
  }
  function schedule(event) {
    if (frame || (event?.target instanceof Node && panel.contains(event.target))) return
    frame=requestAnimationFrame(place)
  }
  document.addEventListener('scroll',schedule,{passive:true,capture:true,signal})
  window.addEventListener('resize',schedule,{signal})
  viewport?.addEventListener('resize',schedule,{signal})
  viewport?.addEventListener('scroll',schedule,{signal})
  const resized=new ResizeObserver(()=>schedule())
  resized.observe(trigger)
  place()
  return ()=>{
    lifetime.abort()
    resized.disconnect()
    cancelAnimationFrame(frame)
  }
}
