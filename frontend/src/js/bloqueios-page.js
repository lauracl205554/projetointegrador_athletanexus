import '../styles/main.css';
import { apiRequest } from './api.js';
import { clearAuthSession, getToken } from './auth-storage.js';
import { startUnreadBadgePolling } from './notifications-ui.js';

function byId(id) { return document.getElementById(id); }
function setYear() { const el = byId('ano-atual'); if (el) el.textContent = String(new Date().getFullYear()); }
function escapeHtml(str) {
  return String(str ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
}

function setFeedback(message, type = 'info') {
  const el = byId('blocks-feedback');
  el.textContent = message;
  el.dataset.type = type;
}

function renderItems(items) {
  const container = byId('blocks-list');
  if (!items || items.length === 0) {
    container.innerHTML = '<p class="text-muted">VocÃª nÃ£o bloqueou nenhum usuÃ¡rio.</p>';
    return;
  }

  container.innerHTML = items.map((item) => `
    <div class="simple-list__item">
      <div>
        <strong>${escapeHtml(item.user.nome)}</strong>
        <span class="text-muted">@${escapeHtml(item.user.username || '')} â€¢ ${escapeHtml(item.user.tipoPerfil || 'usuÃ¡rio')}</span>
      </div>
      <div style="display:flex; gap:.5rem; align-items:center; flex-wrap:wrap;">
        ${item.user.tipoPerfil === 'atleta' ? `<a class="btn btn--secondary btn--small" href="/buscar-atletas.html">Buscar perfil</a>` : ''}
        <button class="btn btn--primary btn--small" data-unblock-id="${item.user.id}">Desbloquear</button>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('[data-unblock-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-unblock-id');
      if (!window.confirm('Deseja desbloquear este usuÃ¡rio?')) return;
      btn.disabled = true;
      try {
        await apiRequest(`/users/${encodeURIComponent(id)}/block`, { method: 'DELETE', auth: true });
        setFeedback('UsuÃ¡rio desbloqueado.', 'success');
        await loadBlocks();
      } catch (error) {
        setFeedback(error.message || 'NÃ£o foi possÃ­vel desbloquear.', 'error');
        btn.disabled = false;
      }
    });
  });
}

async function loadBlocks() {
  setFeedback('Carregando bloqueios...', 'info');
  try {
    const data = await apiRequest('/users/blocked', { auth: true });
    renderItems(data.items || []);
    setFeedback('', 'info');
  } catch (error) {
    if (error.status === 401) {
      clearAuthSession();
      window.location.href = '/login.html';
      return;
    }
    setFeedback(error.message || 'Erro ao carregar bloqueios.', 'error');
    byId('blocks-list').innerHTML = '<p class="text-muted">NÃ£o foi possÃ­vel carregar a lista.</p>';
  }
}

async function init() {
  setYear();
  startUnreadBadgePolling();
  if (!getToken()) {
    window.location.href = '/login.html';
    return;
  }
  await loadBlocks();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

