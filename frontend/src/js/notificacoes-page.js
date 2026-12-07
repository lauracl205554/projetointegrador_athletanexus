import '../styles/main.css';
import { apiRequest } from './api.js';
import { getToken } from './auth-storage.js';
import { startUnreadBadgePolling, refreshUnreadBadge } from './notifications-ui.js';

function byId(id) { return document.getElementById(id); }
function escapeHtml(str) {
  return String(str ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
}
function fmt(v) { const d = new Date(v); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('pt-BR'); }
function setFeedback(msg, type='info') { const el = byId('notif-feedback'); el.textContent = msg; el.dataset.type = type; }

function linkFor(n) {
  if (n.referenciaTipo === 'conversa' && n.referenciaId) return `/mensagens.html?conversationId=${encodeURIComponent(n.referenciaId)}`;
  if (n.referenciaTipo === 'post' && n.referenciaId) return `/feed.html`;
  return null;
}

function render(items) {
  const el = byId('notif-list');
  if (!items.length) {
    el.innerHTML = '<div class="card empty-state"><h3>Nenhuma notificação</h3><p class="text-muted">Quando houver novidades, elas aparecerão aqui.</p></div>';
    return;
  }
  el.innerHTML = items.map((n) => {
    const href = linkFor(n);
    const badge = n.lida ? '<span class="badge">Lida</span>' : '<span class="badge badge--warn">Nova</span>';
    const action = !n.lida ? `<button class="btn btn--ghost btn--small" data-read-id="${n.id}">Marcar como lida</button>` : '';
    const open = href ? `<a class="btn btn--secondary btn--small" href="${href}">Abrir</a>` : '';
    return `
      <article class="card" style="padding:1rem;">
        <div style="display:flex; justify-content:space-between; gap:.75rem; align-items:flex-start; flex-wrap:wrap;">
          <div>
            <div style="display:flex; gap:.5rem; align-items:center; flex-wrap:wrap; margin-bottom:.25rem;">
              <strong>${escapeHtml(n.titulo || 'Notificação')}</strong>
              ${badge}
            </div>
            <p style="color:#314238;">${escapeHtml(n.mensagem || '')}</p>
            <p class="text-muted" style="margin-top:.35rem; font-size:.8rem;">${escapeHtml(fmt(n.criadoEm))}</p>
          </div>
          <div style="display:flex; gap:.5rem; flex-wrap:wrap;">
            ${open}
            ${action}
          </div>
        </div>
      </article>`;
  }).join('');

  el.querySelectorAll('[data-read-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-read-id');
      btn.disabled = true;
      try {
        await apiRequest(`/notifications/${encodeURIComponent(id)}/read`, { method:'POST', auth:true });
        await load();
        await refreshUnreadBadge();
      } catch (e) {
        setFeedback(e.message || 'Não foi possível marcar como lida.', 'error');
      }
    });
  });
}

async function load() {
  setFeedback('', 'info');
  try {
    const data = await apiRequest('/notifications', { auth: true });
    render(Array.isArray(data.items) ? data.items : []);
  } catch (e) {
    if (e.status === 401) { window.location.href = '/login.html'; return; }
    setFeedback(e.message || 'Erro ao carregar notificações.', 'error');
    byId('notif-list').innerHTML = '';
  }
}

async function init() {
  const year = byId('ano-atual'); if (year) year.textContent = String(new Date().getFullYear());
  if (!getToken()) { window.location.href = '/login.html'; return; }
  startUnreadBadgePolling();
  byId('btn-refresh').addEventListener('click', load);
  byId('btn-read-all').addEventListener('click', async () => {
    const btn = byId('btn-read-all');
    btn.disabled = true;
    try {
      await apiRequest('/notifications/read-all', { method:'POST', auth:true });
      await load();
      await refreshUnreadBadge();
    } catch (e) {
      setFeedback(e.message || 'Não foi possível marcar todas como lidas.', 'error');
    } finally { btn.disabled = false; }
  });
  await load();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
