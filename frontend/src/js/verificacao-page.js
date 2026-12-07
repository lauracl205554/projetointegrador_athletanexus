import '../styles/main.css';
import { apiRequest } from './api.js';
import { clearAuthSession, getStoredUser, getToken } from './auth-storage.js';
import { applyApiFieldErrors, clearFormErrors, showFormFeedback } from './form-utils.js';
import { startUnreadBadgePolling } from './notifications-ui.js';

function byId(id) { return document.getElementById(id); }
function setYear() { const el = byId('ano-atual'); if (el) el.textContent = String(new Date().getFullYear()); }

function statusLabel(status) {
  const map = {
    nao_enviado: 'NÃ£o enviado',
    pendente: 'Pendente (documento enviado)',
    verificado: 'Verificado',
    rejeitado: 'Rejeitado',
  };
  return map[status] || status;
}

function renderStatus(data) {
  const box = byId('verification-status-text');
  const v = data.verification || {};
  const rules = data.rules || {};
  const parts = [
    `<strong>Status:</strong> ${statusLabel(v.status || 'nao_enviado')}`,
  ];
  if (v.tipoDocumento) parts.push(`<strong>Documento:</strong> ${String(v.tipoDocumento).toUpperCase()} ${v.documentoMascara ? `(${v.documentoMascara})` : ''}`);
  if (v.tipoOrganizacao) parts.push(`<strong>Tipo:</strong> ${v.tipoOrganizacao.replace('_', ' ')}`);
  if (v.nomeLegal) parts.push(`<strong>Nome legal:</strong> ${v.nomeLegal}`);
  if (rules.message) parts.push(`<span class="text-muted">${rules.message}</span>`);
  box.innerHTML = parts.join('<br>');
}

function applyUserDefaults(user) {
  const org = byId('tipoOrganizacao');
  const doc = byId('tipoDocumento');
  if (!user) return;
  if (user.tipoPerfil === 'clube') {
    org.value = 'clube_formal';
    doc.value = 'cnpj';
  } else {
    org.value = 'pessoa_fisica';
    doc.value = 'cpf';
  }
}

function syncDocByOrg() {
  const org = byId('tipoOrganizacao').value;
  const doc = byId('tipoDocumento');
  if (org === 'clube_formal') doc.value = 'cnpj';
  if (org === 'time_amador') doc.value = 'cpf';
}

async function loadStatus() {
  const data = await apiRequest('/verifications/me', { auth: true });
  renderStatus(data);
  return data;
}

async function init() {
  setYear();
  startUnreadBadgePolling();
  if (!getToken()) { window.location.href = '/login.html'; return; }

  const user = getStoredUser();
  applyUserDefaults(user);
  byId('tipoOrganizacao').addEventListener('change', syncDocByOrg);

  const form = byId('verification-form');
  const feedback = byId('form-feedback');
  const btn = byId('btn-verificar');

  try {
    const data = await loadStatus();
    // Pre-fill some values
    if (data?.verification?.tipoOrganizacao) byId('tipoOrganizacao').value = data.verification.tipoOrganizacao;
    if (data?.verification?.tipoDocumento) byId('tipoDocumento').value = data.verification.tipoDocumento;
    if (data?.verification?.nomeLegal) byId('nomeLegal').value = data.verification.nomeLegal;
  } catch (error) {
    if (error.status === 401) { clearAuthSession(); window.location.href = '/login.html'; return; }
    showFormFeedback(feedback, error.message || 'NÃ£o foi possÃ­vel carregar verificaÃ§Ã£o.', 'error');
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(form);
    showFormFeedback(feedback, '', 'info');
    btn.disabled = true;
    btn.textContent = 'Enviando...';

    try {
      const payload = {
        tipoOrganizacao: byId('tipoOrganizacao').value,
        tipoDocumento: byId('tipoDocumento').value,
        documentoNumero: byId('documentoNumero').value,
        nomeLegal: byId('nomeLegal').value.trim() || null,
      };
      const result = await apiRequest('/verifications/me', {
        method: 'POST',
        auth: true,
        body: JSON.stringify(payload),
      });
      showFormFeedback(feedback, result.message || 'VerificaÃ§Ã£o enviada.', 'success');
      renderStatus(result);
      byId('documentoNumero').value = '';
    } catch (error) {
      if (error.status === 401) { clearAuthSession(); window.location.href = '/login.html'; return; }
      applyApiFieldErrors(form, error.details);
      showFormFeedback(feedback, error.message || 'NÃ£o foi possÃ­vel enviar verificaÃ§Ã£o.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Enviar verificaÃ§Ã£o';
    }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

