import '../styles/main.css';
import { apiRequest } from './api.js';
import { saveAuthSession } from './auth-storage.js';
import { applyApiFieldErrors, clearFormErrors, setFieldError, setSubmitting, showFormFeedback } from './form-utils.js';

function setCurrentYear() {
  const el = document.getElementById('ano-atual');
  if (el) el.textContent = String(new Date().getFullYear());
}

function validateLoginForm(form) {
  clearFormErrors(form);
  const email = form.email.value.trim().toLowerCase();
  const senha = form.senha.value;

  let ok = true;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setFieldError(form, 'email', 'Informe um e-mail válido.');
    ok = false;
  }
  if (!senha) {
    setFieldError(form, 'senha', 'Informe sua senha.');
    ok = false;
  }
  return { ok, email, senha };
}

function initLoginPage() {
  setCurrentYear();
  const form = document.getElementById('login-form');
  const feedback = document.getElementById('form-feedback');
  const button = document.getElementById('btn-login');
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    showFormFeedback(feedback, '', 'info');

    const { ok, email, senha } = validateLoginForm(form);
    if (!ok) return;

    setSubmitting(button, true, 'Entrando...');
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, senha })
      });

      saveAuthSession(data);
      showFormFeedback(feedback, 'Login realizado com sucesso! Redirecionando...', 'success');
      const destino = data?.user?.tipoPerfil === 'atleta' ? '/perfil.html' : '/';
      setTimeout(() => { window.location.href = destino; }, 700);
    } catch (error) {
      applyApiFieldErrors(form, error.details);
      showFormFeedback(feedback, error.message || 'Não foi possível entrar.', 'error');
    } finally {
      setSubmitting(button, false, 'Entrando...');
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initLoginPage);
} else {
  initLoginPage();
}
