let nextId = 0;
const controls = new WeakMap();

function node(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text) element.textContent = text;
  return element;
}

export const appSelect = {
  mounted(select) {
    if (!select.multiple && select.size > 1) return;
    const supportsPopover = typeof HTMLElement.prototype.showPopover === 'function';
    const id = 'matriq-options-' + ++nextId;
    const wrapper = node('div', 'app-select');
    const trigger = node('button', 'app-select-trigger');
    trigger.type = 'button';
    trigger.setAttribute('role', 'combobox');
    trigger.setAttribute('aria-controls', id);
    trigger.setAttribute('aria-expanded', 'false');
    const caption = node('span', 'app-select-caption');
    const chevron = node('span', 'app-select-chevron');
    chevron.setAttribute('aria-hidden', 'true');
    trigger.append(caption, chevron);

    const panel = node('div', 'app-select-panel');
    if (supportsPopover) panel.setAttribute('popover', 'manual');
    else panel.hidden = true;
    panel.dataset.lenisPrevent = '';
    const search = node('input', 'app-select-search');
    search.type = 'search';
    search.placeholder = 'Cari pilihan…';
    search.setAttribute('role', 'combobox');
    search.setAttribute('aria-expanded', 'true');
    search.setAttribute('aria-controls', id);
    search.setAttribute('aria-label', 'Cari pilihan');
    const list = node('div', 'app-select-list');
    list.id = id;
    if (select.multiple) list.setAttribute('aria-multiselectable','true');
    list.setAttribute('role', 'listbox');
    panel.append(search, list);
    const message = node('span', 'app-select-error');
    message.id = id + '-error';
    message.setAttribute('role', 'alert');
    message.hidden = true;
    wrapper.append(trigger, panel, message);
    select.after(wrapper);
    const previousTabIndex = select.getAttribute('tabindex');
    const previousAriaHidden = select.getAttribute('aria-hidden');
    select.classList.add('app-select-native');
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');

    let open = false;
    let active = -1;
    let visible = [];
    let buttons = [];
    let openingListeners;
    function setActive(index) {
      active = index;
      buttons.forEach((button, i) => button.toggleAttribute('data-active', i === index));
      const item = buttons[index];
      for (const control of [trigger, search]) {
        if (item) control.setAttribute('aria-activedescendant', item.id);
        else control.removeAttribute('aria-activedescendant');
      }
      item?.scrollIntoView({ block: 'nearest' });
    }
    function render() {
      const term = search.value.trim().toLocaleLowerCase('id');
      visible = Array.from(select.options).filter(option => !option.hidden && option.label.toLocaleLowerCase('id').includes(term));
      buttons = visible.map((option, index) => {
        const row = node('button', 'app-select-option');
        row.type = 'button';
        row.tabIndex = -1;
        row.id = id + '-' + index;
        row.disabled = option.disabled || Boolean(option.closest('optgroup')?.disabled);
        row.setAttribute('role', 'option');
        row.setAttribute('aria-selected', String(option.selected));
        row.append(node('span', '', option.label), node('span', 'app-select-check', option.selected ? '✓' : ''));
        row.addEventListener('pointerdown', event => event.preventDefault());
        row.addEventListener('click', () => choose(index));
        return row;
      });
      list.replaceChildren(...(buttons.length ? buttons : [node('p', 'app-select-empty', 'Pilihan tidak ditemukan.')]));
      const selected = buttons.findIndex((button, i) => visible[i].selected && !button.disabled);
      setActive(selected >= 0 ? selected : buttons.findIndex(button => !button.disabled));
    }
    function position() {
      const box = trigger.getBoundingClientRect();
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop || 0, left = viewport?.offsetLeft || 0;
      const bottom = top + (viewport?.height || document.documentElement.clientHeight);
      const right = left + (viewport?.width || document.documentElement.clientWidth);
      if (box.bottom < top || box.top > bottom) return close();
      const below = bottom - box.bottom - 8, above = box.top - top - 8;
      const upward = below < 210 && above > below;
      const width = Math.min(right - left - 16, Math.max(box.width, 176));
      Object.assign(panel.style, {
        left: Math.max(left + 8, Math.min(box.left, right - width - 8)) + 'px',
        width: width + 'px',
        maxHeight: Math.max(0, Math.min(320, upward ? above : below)) + 'px',
        top: (upward ? box.top - 4 : box.bottom + 4) + 'px',
        transform: upward ? 'translateY(-100%)' : '',
      });
    }
    function close(restore = false) {
      if (!open) return;
      open = false;
      openingListeners?.abort();
      if (supportsPopover) panel.hidePopover();
      else panel.hidden = true;
      panel.classList.remove('app-select-open');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.removeAttribute('aria-activedescendant');
      if (restore && !trigger.disabled) trigger.focus({ preventScroll: true });
    }
    function show() {
      if (open || trigger.disabled) return;
      open = true;
      trigger.setAttribute('aria-expanded', 'true');
      search.hidden = select.options.length < 8;
      search.value = '';
      if (supportsPopover) panel.showPopover();
      else panel.hidden = false;
      panel.classList.add('app-select-open');
      position();
      if (!open) return;
      render();
      openingListeners = new AbortController();
      const signal = openingListeners.signal;
      document.addEventListener('pointerdown', event => {
        if (!wrapper.contains(event.target) && event.target !== select) close();
      }, { capture: true, signal });
      document.addEventListener('scroll', event => { if (!panel.contains(event.target)) position(); }, { capture: true, signal });
      window.addEventListener('resize', position, { signal });
      window.visualViewport?.addEventListener('resize', position, { signal });
      window.visualViewport?.addEventListener('scroll', position, { signal });
      if (!search.hidden) search.focus({ preventScroll: true });
    }
    function choose(index) {
      if (!buttons[index] || buttons[index].disabled) return;
      if (select.multiple) visible[index].selected = !visible[index].selected;
      else select.selectedIndex = visible[index].index;
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
      if (!select.multiple) close(true);
      sync();
    }
    function keys(event) {
      const { key } = event;
      if (key === 'Tab') { close(event.target === search); return; }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', 'Escape', ' '].includes(key)) return;
      if ((key === ' ' || key === 'Home' || key === 'End') && event.target === search) return;
      if (!open && key === 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      if (key === 'Escape') return close(true);
      if (!open) return show();
      if (key === 'Enter' || key === ' ') return choose(active);
      if (key === 'Home' || key === 'End') {
        setActive(key === 'Home' ? buttons.findIndex(button => !button.disabled) : buttons.findLastIndex(button => !button.disabled));
        return;
      }
      const step = key === 'ArrowDown' ? 1 : -1;
      for (let index = active + step; index >= 0 && index < buttons.length; index += step) {
        if (!buttons[index].disabled) { setActive(index); break; }
      }
    }
    function sync() {
      const labels = Array.from(select.labels || [], label => {
        const copy = label.cloneNode(true);
        copy.querySelectorAll('select, .app-select').forEach(item => item.remove());
        return copy.textContent.trim();
      }).filter(Boolean);
      const labelsSelected = Array.from(select.selectedOptions, option => option.label);
      caption.textContent = labelsSelected.join(', ') || select.getAttribute('placeholder') || 'Pilih opsi';
      trigger.setAttribute('aria-label', select.getAttribute('aria-label') || labels.join(' ') || 'Pilihan');
      trigger.setAttribute('aria-required', String(select.required));
      trigger.disabled = select.matches(':disabled');
      if (trigger.disabled) close();
      if (!message.hidden && select.validity.valid) {
        message.hidden = true;
        trigger.removeAttribute('aria-invalid');
        trigger.removeAttribute('aria-describedby');
      }
      if (open) render();
    }
    function invalid(event) {
      event.preventDefault();
      message.textContent = select.validationMessage;
      message.hidden = false;
      trigger.setAttribute('aria-invalid', 'true');
      trigger.setAttribute('aria-describedby', message.id);
      if (!document.activeElement?.matches('[aria-invalid="true"]')) trigger.focus();
    }
    const lifetime = new AbortController();
    const signal = lifetime.signal;
    select.addEventListener('change', sync, { signal });
    select.addEventListener('focus', () => trigger.focus({ preventScroll: true }), { signal });
    select.addEventListener('invalid', invalid, { signal });
    trigger.addEventListener('click', event => { event.preventDefault(); if (open) close(); else show(); });
    trigger.addEventListener('keydown', keys);
    panel.addEventListener('keydown', keys);
    search.addEventListener('input', render);
    wrapper.addEventListener('focusout', event => {
      if (!wrapper.contains(event.relatedTarget)) close();
    });
    const observer = new MutationObserver(sync);
    observer.observe(select, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['disabled', 'selected', 'label', 'required', 'hidden', 'aria-label'] });
    controls.set(select, { sync, dispose() {
      close();
      observer.disconnect();
      lifetime.abort();
      // Vue may still need this next sibling as the insertion anchor for v-if.
      // Remove it after the synchronous patch, before the next paint.
      queueMicrotask(() => wrapper.remove());
      select.classList.remove('app-select-native');
      if (previousTabIndex == null) select.removeAttribute('tabindex'); else select.setAttribute('tabindex', previousTabIndex);
      if (previousAriaHidden == null) select.removeAttribute('aria-hidden'); else select.setAttribute('aria-hidden', previousAriaHidden);
    } });
    // v-model may select the initial option after this directive mounts.
    queueMicrotask(() => controls.get(select)?.sync());
  },
  updated(select) { queueMicrotask(() => controls.get(select)?.sync()); },
  beforeUnmount(select) {
    controls.get(select)?.dispose();
    controls.delete(select);
  },
};
