export function setFieldError(form, fieldName, message) {
  const errorEl = form.querySelector(`#erro-${fieldName}`);
  const input = form.querySelector(`[name="${fieldName}"]`);
  if (errorEl) errorEl.textContent = message || '';
  if (input) {
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }
}

export function clearFormErrors(form) {
  form.querySelectorAll('.field__error').forEach((el) => { el.textContent = ''; });
  form.querySelectorAll('[aria-invalid="true"]').forEach((el) => el.removeAttribute('aria-invalid'));
}

export function showFormFeedback(el, message, type = 'info') {
  if (!el) return;
  el.textContent = message;
  el.dataset.type = type;
}

export function setSubmitting(button, isSubmitting, loadingLabel) {
  if (!button) return;
  if (!button.dataset.originalLabel) button.dataset.originalLabel = button.textContent;
  button.disabled = isSubmitting;
  button.textContent = isSubmitting ? loadingLabel : button.dataset.originalLabel;
}

export function applyApiFieldErrors(form, details) {
  if (!Array.isArray(details)) return;
  details.forEach((item) => {
    if (item?.field && item?.message) {
      setFieldError(form, item.field, item.message);
    }
  });
}
