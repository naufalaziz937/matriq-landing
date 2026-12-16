// Keep HTML constraints and the original submit handlers. Replace browser bubbles
// only inside member forms, including the teleported onboarding form.
export default defineNuxtPlugin(() => {
  const messages = new WeakMap();
  let sequence = 0;
  function clear(field) {
    const entry = messages.get(field);
    if (!entry) return;
    entry.message.remove();
    field.removeAttribute('aria-invalid');
    if (entry.description) field.setAttribute('aria-describedby', entry.description);
    else field.removeAttribute('aria-describedby');
    messages.delete(field);
  }
  document.addEventListener('invalid', event => {
    const field = event.target;
    if (!field.closest('.member-ui') || !field.matches('input, textarea')) return;
    event.preventDefault();
    clear(field);
    const validity = field.validity;
    const message = document.createElement('span');
    message.id = 'member-error-' + ++sequence;
    message.className = 'mt-1 block text-xs font-medium text-rose-700';
    message.setAttribute('role', 'alert');
    message.textContent = validity.valueMissing ? 'Kolom ini wajib diisi.'
      : validity.typeMismatch && field.type === 'email' ? 'Masukkan alamat email yang valid.'
      : validity.tooShort ? 'Masukkan minimal ' + field.minLength + ' karakter.'
      : validity.rangeUnderflow ? 'Nilai minimum ' + field.min + '.'
      : validity.rangeOverflow ? 'Nilai maksimum ' + field.max + '.'
      : 'Periksa kembali format isian ini.';
    const description = field.getAttribute('aria-describedby');
    messages.set(field, { message, description });
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', [description, message.id].filter(Boolean).join(' '));
    const parent = field.parentElement;
    (parent.classList.contains('relative') ? parent : field).after(message);
    if (field === field.form?.querySelector(':invalid')) field.focus();
  }, true);
  document.addEventListener('input', event => clear(event.target), true);
});
