let locks = 0;
let restore: (() => void) | undefined;

type ScrollEngine = {
  isStopped: boolean;
  stop: () => void;
  start: () => void;
  resize: () => void;
  scrollTo: (position: number, options: { immediate: boolean; force: boolean }) => void;
};

export function lockBodyScroll(engine?: ScrollEngine) {
  if (locks++ === 0) {
    const root = document.documentElement;
    const body = document.body;
    const x = window.scrollX, y = window.scrollY;
    const scrollbar = window.innerWidth - root.clientWidth;
    const rootOverflow = root.style.overflow;
    const properties = ['position', 'top', 'left', 'width', 'paddingRight', 'overflow'] as const;
    const previous = properties.map(property => body.style[property]);
    const padding = parseFloat(getComputedStyle(body).paddingRight) || 0;
    const resumeEngine = engine && !engine.isStopped;
    if (resumeEngine) engine.stop();
    root.style.overflow = 'hidden';
    Object.assign(body.style, {
      position: 'fixed', top: `-${y}px`, left: `-${x}px`, width: '100%',
      paddingRight: `${padding + scrollbar}px`, overflow: 'hidden',
    });
    restore = () => {
      properties.forEach((property, index) => { body.style[property] = previous[index]!; });
      root.style.overflow = rootOverflow;
      window.scrollTo({ left: x, top: y, behavior: 'instant' });
      if (resumeEngine) {
        engine.resize();
        engine.start();
        engine.scrollTo(y, { immediate: true, force: true });
      }
    };
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--locks === 0) { restore?.(); restore = undefined; }
  };
}
