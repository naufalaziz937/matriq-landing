import { lockBodyScroll } from '~/composables/useBodyScrollLock';

const stack = [];
let inerted = [];
const focusable = 'button, input, select, textarea, a[href], [tabindex]';

function controls(element) {
  return [...element.querySelectorAll(focusable)].filter(node =>
    !node.matches(':disabled, [tabindex="-1"], [aria-hidden="true"]') &&
    !node.closest('[inert]') && node.getClientRects().length > 0);
}

function updateBackground() {
  for (const element of inerted) element.inert = false;
  inerted = [];
  const top = stack.at(-1);
  if (!top) return;
  for (let child = top.element; child.parentElement && child !== document.body; child = child.parentElement) {
    for (const sibling of child.parentElement.children) {
      if (sibling === child || sibling.inert || !(sibling instanceof HTMLElement) || sibling.hasAttribute('data-sheet-backdrop')) continue;
      sibling.inert = true;
      inerted.push(sibling);
    }
  }
}

function keydown(event) {
  const top = stack.at(-1);
  if (!top || event.defaultPrevented) return;
  const { element } = top;
  if (event.key === 'Escape') {
    if (element.getAttribute('aria-busy') === 'true') return;
    const close = element.querySelector('button[aria-label^="Tutup"]') ||
      [...element.querySelectorAll('button')].find(button => button.textContent.trim() === 'Batal');
    if (typeof top.close === 'function') top.close();
    else if (close && !close.disabled) close.click();
    else return;
    event.preventDefault();
    event.stopPropagation();
  }
  if (event.key !== 'Tab') return;
  const items = controls(element);
  const first = items[0], last = items.at(-1);
  if (!items.length) { event.preventDefault(); return; }
  if (!element.contains(document.activeElement) || document.activeElement === element ||
      (event.shiftKey ? document.activeElement === first : document.activeElement === last)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus({ preventScroll: true });
  }
}

export const vLearningDialog = {
  mounted(element, binding) {
    if (binding.value === false) return;
    const entry = { element, close: binding.value, opener: document.activeElement, unlock: lockBodyScroll(binding.instance?.$lenis) };
    stack.push(entry);
    if (stack.length === 1) document.addEventListener('keydown', keydown);
    if (!element.hasAttribute('tabindex')) element.tabIndex = -1;
    element.dataset.lenisPrevent = '';
    element.classList.add('app-dialog-surface');
    const backdrop = element.parentElement;
    if (backdrop?.classList.contains('fixed')) backdrop.classList.add('app-dialog-backdrop');
    updateBackground();
    if (!element.contains(document.activeElement)) {
      const items = controls(element);
      (items.find(item => item.hasAttribute('data-modal-focus')) || items[0] || element).focus({ preventScroll: true });
    }
  },
  updated(element, binding) {
    const entry = stack.find(item => item.element === element);
    if (entry) entry.close = binding.value;
  },
  unmounted(element) {
    const index = stack.findIndex(item => item.element === element);
    if (index < 0) return;
    const wasTop = index === stack.length - 1;
    const [entry] = stack.splice(index, 1);
    entry.unlock();
    updateBackground();
    if (!stack.length) document.removeEventListener('keydown', keydown);
    const top = stack.at(-1)?.element;
    if (wasTop && entry.opener?.isConnected && !entry.opener.closest('[inert]')) {
      entry.opener.focus({ preventScroll: true });
    } else if (wasTop && top) {
      (controls(top)[0] || top).focus({ preventScroll: true });
    }
  },
};
