export function studyKey(e) {
  if (document.documentElement.dataset.studyKeys === 'off') return ''
  if (e.defaultPrevented || e.isComposing || e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey ||
      e.target.isContentEditable || e.target.closest?.('input,textarea,select,[role=textbox],[role=combobox],[role=listbox],[role=slider],[role=menu],a,summary') ||
      document.querySelector('dialog:modal,.app-select-open') ||
      [...document.querySelectorAll('[aria-modal=true],[aria-expanded=true][aria-haspopup],[role=listbox]')].some(el=>el.getClientRects().length)) return ''
  return e.key.length === 1 ? e.key.toUpperCase() : e.key
}
