import '../styles/main.css';
import { apiRequest } from './api.js';
import { clearAuthSession, getStoredUser, getToken } from './auth-storage.js';
import { startUnreadBadgePolling, refreshUnreadBadge } from './notifications-ui.js';

function byId(id) { return document.getElementById(id); }
function setYear() { const el = byId('ano-atual'); if (el) el.textContent = String(new Date().getFullYear()); }
function escapeHtml(str) {
  return String(str ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function setFeedback(message, type = 'info') {
  const el = byId('matches-feedback');
  el.textContent = message;
  el.dataset.type = type;
}

function statusBadge(status) {
  if (status === 'aceito') return '<span class="badge badge--success">Match</span>';
  if (status === 'recusado') return '<span class="badge badge--danger">Recusado</span>';
  return '<span class="badge badge--warn">Pendente</span>';
}

function formatDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('pt-BR');
}

async function openChatFromMatch(matchId, btn) {
  const original = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Abrindo...';
  try {
    const result = await apiRequest('/chat/conversations/open', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ matchId }),
    });
    window.location.href = `/mensagens.html?conversationId=${encodeURIComponent(result.conversationId)}`;
  } catch (error) {
    btn.disabled = false;
    btn.textContent = original;
    setFeedback(error.message || 'Não foi possível abrir o chat.', 'error');
  }
}

function renderAthleteView(data) {
  const subtitle = byId('matches-subtitle');
  subtitle.textContent = 'Veja quem demonstrou interesse no seu perfil e aceite para formar um match.';

  const summary = data.summary || { total: 0, pendentes: 0, aceitos: 0, recusados: 0 };
  byId('matches-summary').textContent = `${summary.total} interesse(s) • ${summary.pendentes} pendente(s) • ${summary.aceitos} match(es)`;

  const container = byId('matches-list');
  const items = data.items || [];
  if (items.length === 0) {
    container.innerHTML = '<p class="text-muted">Nenhum interesse recebido ainda. Complete seu perfil para aumentar sua visibilidade.</p>';
    return;
  }

  container.innerHTML = items.map((item) => {
    const r = item.recrutador;
    const when = formatDate(item.criadoEm);
    const message = item.mensagem ? `<p class="text-muted" style="margin-top:.35rem;">"${escapeHtml(item.mensagem)}"</p>` : '';
    const actions = item.status === 'pendente'
      ? `<div style="display:flex; gap:.5rem; flex-wrap:wrap;">
           <button class="btn btn--primary btn--small" data-accept-id="${item.id}">Aceitar match</button>
           <button class="btn btn--secondary btn--small" data-reject-id="${item.id}">Recusar</button>
         </div>`
      : `<div style="display:flex; gap:.5rem; flex-wrap:wrap; align-items:center;">
           ${item.status === 'aceito' ? `<button class="btn btn--primary btn--small" data-chat-match-id="${item.id}">Abrir chat</button>` : ''}
           <span class="text-muted">${item.status === 'aceito' ? 'Conexão confirmada.' : 'Interesse recusado.'}</span>
         </div>`;

    return `
      <div class="simple-list__item simple-list__item--stack" style="align-items:stretch;">
        <div style="display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; flex-wrap:wrap;">
          <div>
            <strong>${escapeHtml(r.nome)}</strong>
            <span class="text-muted">@${escapeHtml(r.username || '')} • ${escapeHtml(r.tipoPerfil || '')}</span>
            ${when ? `<div class="text-muted" style="font-size:.85rem; margin-top:.2rem;">${escapeHtml(when)}</div>` : ''}
          </div>
          <div>${statusBadge(item.status)}</div>
        </div>
        ${message}
        <div style="margin-top:.5rem;">${actions}</div>
      </div>`;
  }).join('');

  container.querySelectorAll('[data-accept-id]').forEach((btn) => {
    btn.addEventListener('click', async () => handleRespond(btn, 'accept', 'Match confirmado!'));
  });
  container.querySelectorAll('[data-reject-id]').forEach((btn) => {
    btn.addEventListener('click', async () => handleRespond(btn, 'reject', 'Interesse recusado.'));
  });
  container.querySelectorAll('[data-chat-match-id]').forEach((btn) => {
    btn.addEventListener('click', () => openChatFromMatch(btn.getAttribute('data-chat-match-id'), btn));
  });
}

async function handleRespond(btn, action, successMessage) {
  const id = action === 'accept' ? btn.getAttribute('data-accept-id') : btn.getAttribute('data-reject-id');
  const label = action === 'accept' ? 'aceitar este match' : 'recusar este interesse';
  if (!window.confirm(`Tem certeza que deseja ${label}?`)) return;
  btn.disabled = true;
  try {
    await apiRequest(`/matches/${encodeURIComponent(id)}/${action}`, { method: 'POST', auth: true });
    setFeedback(successMessage, 'success');
    await loadMatches();
  } catch (error) {
    setFeedback(error.message || 'Não foi possível atualizar o interesse.', 'error');
    btn.disabled = false;
  }
}

function renderRecruiterView(data) {
  const subtitle = byId('matches-subtitle');
  subtitle.textContent = 'Acompanhe os interesses enviados aos atletas. Quando um atleta aceita, o match é confirmado.';

  const summary = data.summary || { total: 0, pendentes: 0, aceitos: 0, recusados: 0 };
  byId('matches-summary').textContent = `${summary.total} interesse(s) enviado(s) • ${summary.pendentes} pendente(s) • ${summary.aceitos} match(es)`;

  const container = byId('matches-list');
  const items = data.items || [];
  if (items.length === 0) {
    container.innerHTML = '<p class="text-muted">Você ainda não enviou interesses. Busque atletas e demonstre interesse pelo perfil.</p>';
    return;
  }

  container.innerHTML = items.map((item) => {
    const a = item.atleta;
    const when = formatDate(item.criadoEm);
    const meta = [a.modalidade, a.posicaoPrincipal, a.local].filter(Boolean).join(' • ');
    const profileLink = a.perfilId ? `<a class="btn btn--secondary btn--small" href="/atleta.html?id=${encodeURIComponent(a.perfilId)}">Ver perfil</a>` : '';
    const message = item.mensagem ? `<p class="text-muted" style="margin-top:.35rem;">Sua mensagem: "${escapeHtml(item.mensagem)}"</p>` : '';
    const chatBtn = item.status === 'aceito' ? `<button class="btn btn--primary btn--small" data-chat-match-id="${item.id}">Abrir chat</button>` : '';

    return `
      <div class="simple-list__item simple-list__item--stack" style="align-items:stretch;">
        <div style="display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; flex-wrap:wrap;">
          <div>
            <strong>${escapeHtml(a.nome)}</strong>
            <span class="text-muted">@${escapeHtml(a.username || '')}${meta ? ` • ${escapeHtml(meta)}` : ''}</span>
            ${when ? `<div class="text-muted" style="font-size:.85rem; margin-top:.2rem;">Enviado em ${escapeHtml(when)}</div>` : ''}
          </div>
          <div>${statusBadge(item.status)}</div>
        </div>
        ${message}
        <div style="margin-top:.5rem; display:flex; gap:.5rem; flex-wrap:wrap; align-items:center;">
          ${profileLink}
          ${chatBtn}
          ${item.status === 'aceito' ? '<span class="text-muted">O atleta aceitou seu interesse. Match confirmado!</span>' : ''}
          ${item.status === 'pendente' ? '<span class="text-muted">Aguardando resposta do atleta.</span>' : ''}
          ${item.status === 'recusado' ? '<span class="text-muted">O atleta recusou este interesse.</span>' : ''}
        </div>
      </div>`;
  }).join('');

  container.querySelectorAll('[data-chat-match-id]').forEach((btn) => {
    btn.addEventListener('click', () => openChatFromMatch(btn.getAttribute('data-chat-match-id'), btn));
  });
}

function renderOtherView(data) {
  byId('matches-subtitle').textContent = 'Matches estão disponíveis para atletas e recrutadores.';
  byId('matches-summary').textContent = 'Sem matches para este tipo de perfil.';
  byId('matches-list').innerHTML = `<p class="text-muted">${escapeHtml(data.message || 'No momento, a aba de matches é voltada para atletas e recrutadores (treinadores, olheiros e clubes).')}</p>`;
}

async function loadMatches() {
  setFeedback('', 'info');
  byId('matches-list').innerHTML = '<p class="text-muted">Carregando...</p>';
  try {
    const data = await apiRequest('/matches', { auth: true });
    if (data.role === 'atleta') renderAthleteView(data);
    else if (data.role === 'recrutador') renderRecruiterView(data);
    else renderOtherView(data);
  } catch (error) {
    if (error.status === 401) {
      clearAuthSession();
      window.location.href = '/login.html';
      return;
    }
    setFeedback(error.message || 'Erro ao carregar matches.', 'error');
    byId('matches-list').innerHTML = '<p class="text-muted">Não foi possível carregar os matches.</p>';
    byId('matches-summary').textContent = 'Erro ao carregar.';
  }
}

async function init() {
  setYear();
  if (!getToken()) {
    window.location.href = '/login.html';
    return;
  }
  startUnreadBadgePolling();
  const user = getStoredUser();
  if (user?.tipoPerfil === 'atleta') {
    byId('matches-summary').textContent = 'Carregando interesses recebidos...';
  } else if (['treinador', 'olheiro', 'clube'].includes(user?.tipoPerfil)) {
    byId('matches-summary').textContent = 'Carregando interesses enviados...';
  }
  await loadMatches();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
