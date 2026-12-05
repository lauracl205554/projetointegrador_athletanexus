import '../styles/main.css';
import { apiRequest } from './api.js';
import { saveAuthSession } from './auth-storage.js';
import { applyApiFieldErrors, clearFormErrors, setFieldError, setSubmitting, showFormFeedback } from './form-utils.js';
import { initTagInput } from './tag-input.js';

function setCurrentYear() {
  const el = document.getElementById('ano-atual');
  if (el) el.textContent = String(new Date().getFullYear());
}

const FALLBACK_MODALIDADES = [
  { id: 1, nome: 'Basquete' },
  { id: 2, nome: 'Vôlei de Quadra' },
  { id: 3, nome: 'Futebol' },
  { id: 4, nome: 'Futsal' },
  { id: 5, nome: 'Handebol de Quadra' }
];

function renderModalidades(modalidades) {
  const container = document.getElementById('modalidades-preferidas');
  if (!container) return;
  container.innerHTML = '';
  modalidades.forEach((m) => {
    const label = document.createElement('label');
    label.className = 'chip-option';
    label.innerHTML = `
      <input type="checkbox" name="modalidadesPreferidas" value="${m.id}" />
      <span class="chip-option__label">${escapeHtml(m.nome)}</span>
    `;
    container.appendChild(label);
  });
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getCheckedValues(form, name) {
  return Array.from(form.querySelectorAll(`input[name="${name}"]:checked`)).map((el) => el.value);
}

function collectPreferences(form, tagInputs) {
  const map = Object.fromEntries(tagInputs.map((t) => [t.name, t.getValues()]));
  return {
    topicos: getCheckedValues(form, 'topicos'),
    modalidadesPreferidas: getCheckedValues(form, 'modalidadesPreferidas').map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0),
    palavrasInteresse: map.palavrasInteresse || [],
    palavrasOcultar: map.palavrasOcultar || []
  };
}

function setStep(step) {
  document.querySelectorAll('[data-step]').forEach((panel) => {
    panel.classList.toggle('is-active', panel.dataset.step === String(step));
  });
  document.querySelectorAll('[data-step-indicator]').forEach((el) => {
    const n = Number(el.dataset.stepIndicator);
    el.classList.toggle('is-active', n === step);
    el.classList.toggle('is-done', n < step);
  });
}

function validateAccountStep(form) {
  clearFormErrors(form);
  const nome = form.nome.value.trim().replace(/\s+/g, ' ');
  const username = form.username.value.trim().toLowerCase().replace(/^@+/, '').replace(/\s+/g, '');
  const email = form.email.value.trim().toLowerCase();
  const tipoPerfil = form.tipoPerfil.value;
  const senha = form.senha.value;

  let ok = true;
  if (nome.length < 3) {
    setFieldError(form, 'nome', 'Informe um nome com pelo menos 3 caracteres.');
    ok = false;
  }
  if (!/^[a-z0-9_.]{3,30}$/.test(username)) {
    setFieldError(form, 'username', 'Use 3-30 caracteres: letras minúsculas, números, "_" ou ".".');
    ok = false;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setFieldError(form, 'email', 'Informe um e-mail válido.');
    ok = false;
  }
  if (!tipoPerfil) {
    setFieldError(form, 'tipoPerfil', 'Selecione o tipo de perfil.');
    ok = false;
  }
  if (senha.length < 8) {
    setFieldError(form, 'senha', 'A senha deve ter pelo menos 8 caracteres.');
    ok = false;
  }
  return { ok, nome, username, email, tipoPerfil, senha };
}

async function loadModalidades() {
  try {
    const data = await apiRequest('/modalidades');
    const modalidades = Array.isArray(data?.modalidades) && data.modalidades.length ? data.modalidades : FALLBACK_MODALIDADES;
    renderModalidades(modalidades);
  } catch {
    renderModalidades(FALLBACK_MODALIDADES);
  }
}

function initCadastroPage() {
  setCurrentYear();
  const form = document.getElementById('cadastro-form');
  const feedback = document.getElementById('form-feedback');
  const button = document.getElementById('btn-cadastro');
  const btnProximo = document.getElementById('btn-proximo');
  const btnVoltar = document.getElementById('btn-voltar');
  if (!form) return;

  const tagInputs = Array.from(form.querySelectorAll('[data-name].tag-input')).map(initTagInput);
  loadModalidades();
  setStep(1);

  btnProximo?.addEventListener('click', () => {
    // Preferências são opcionais no MVP; apenas avança.
    setStep(2);
    form.querySelector('#nome')?.focus();
  });

  btnVoltar?.addEventListener('click', () => {
    setStep(1);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    showFormFeedback(feedback, '', 'info');

    const payload = validateAccountStep(form);
    if (!payload.ok) {
      setStep(2);
      return;
    }

    const preferencias = collectPreferences(form, tagInputs);

    setSubmitting(button, true, 'Criando conta...');
    try {
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          nome: payload.nome,
          username: payload.username,
          email: payload.email,
          senha: payload.senha,
          tipoPerfil: payload.tipoPerfil,
          preferencias
        })
      });

      saveAuthSession(data);
      showFormFeedback(feedback, 'Conta criada com sucesso! Redirecionando...', 'success');
      const destino = data?.user?.tipoPerfil === 'atleta' ? '/perfil.html' : '/';
      setTimeout(() => { window.location.href = destino; }, 800);
    } catch (error) {
      // Se o erro for de preferências (raro), volta pro passo 1
      const details = error.details || [];
      const hasPrefError = details.some((d) => String(d.field || '').startsWith('preferencias'));
      if (hasPrefError) setStep(1);
      applyApiFieldErrors(form, error.details);
      showFormFeedback(feedback, error.message || 'Não foi possível criar a conta.', 'error');
    } finally {
      setSubmitting(button, false, 'Criando conta...');
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCadastroPage);
} else {
  initCadastroPage();
}
