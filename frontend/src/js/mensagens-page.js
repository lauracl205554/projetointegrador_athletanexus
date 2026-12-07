import '../styles/main.css';
import { apiRequest } from './api.js';
import { clearAuthSession, getToken } from './auth-storage.js';
import { startUnreadBadgePolling, refreshUnreadBadge } from './notifications-ui.js';

function byId(id) { return document.getElementById(id); }
function setYear() { const el = byId('ano-atual'); if (el) el.textContent = String(new Date().getFullYear()); }
function escapeHtml(str) {
  return String(str ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}
function formatDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('pt-BR');
}
function setFeedback(message, type = 'info') {
  const el = byId('chat-feedback');
  el.textContent = message;
  el.dataset.type = type;
}
function setMsgError(message = '') {
  const el = byId('erro-mensagem');
  if (el) el.textContent = message;
}

const state = {
  conversations: [],
  activeConversationId: null,
  messages: [],
  loadingMessages: false,
  pollTimer: null,
};

function getConversationIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('conversationId');
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function setActiveConversationInUrl(id) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set('conversationId', String(id));
  else url.searchParams.delete('conversationId');
  window.history.replaceState({}, '', url);
}

function renderConversations() {
  const container = byId('conversations-list');
  const items = state.conversations || [];
  if (!items.length) {
    container.innerHTML = '<p class="text-muted">Nenhuma conversa ainda. Abra o chat pelo perfil de um usuário ou pela aba Matches.</p>';
    return;
  }

  container.innerHTML = items.map((c) => {
    const active = Number(state.activeConversationId) === Number(c.id);
    const other = c.outroUsuario || {};
    const last = c.ultimaMensagem;
    const preview = last?.conteudo ? escapeHtml(last.conteudo).slice(0, 70) : 'Sem mensagens ainda';
    const when = formatDate(last?.criadoEm || c.ultimaMensagemEm || c.atualizadoEm);
    const unread = Number(c.naoLidas || 0);
    return `
      <button type="button" class="simple-list__item" data-conversation-id="${c.id}" style="width:100%; text-align:left; cursor:pointer; border:${active ? '1px solid #1f7a54' : '1px solid #e5ece8'}; background:${active ? '#f1faf6' : '#fff'};">
        <div style="display:flex; justify-content:space-between; gap:.5rem; align-items:flex-start;">
          <div style="min-width:0;">
            <strong style="display:block;">${escapeHtml(other.nome || 'Usuário')}</strong>
            <span class="text-muted" style="font-size:.85rem;">@${escapeHtml(other.username || '')} • ${escapeHtml(other.tipoPerfil || '')}</span>
          </div>
          ${unread > 0 ? `<span class="badge badge--warn">${unread}</span>` : ''}
        </div>
        <p class="text-muted" style="margin-top:.35rem; font-size:.85rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${preview}</p>
        ${when ? `<p class="text-muted" style="margin-top:.15rem; font-size:.75rem;">${escapeHtml(when)}</p>` : ''}
      </button>`;
  }).join('');

  container.querySelectorAll('[data-conversation-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.getAttribute('data-conversation-id'));
      if (!id || id === state.activeConversationId) return;
      state.activeConversationId = id;
      setActiveConversationInUrl(id);
      renderConversations();
      await loadMessages();
    });
  });
}

function renderMessages() {
  const list = byId('messages-list');
  const items = state.messages || [];
  if (!state.activeConversationId) {
    list.innerHTML = '<p class="text-muted">Nenhuma conversa selecionada.</p>';
    return;
  }
  if (!items.length) {
    list.innerHTML = '<p class="text-muted">Nenhuma mensagem ainda. Envie a primeira mensagem.</p>';
    return;
  }

  list.innerHTML = items.map((m) => {
    const mine = Boolean(m.enviadaPorMim);
    return `
      <div style="display:flex; justify-content:${mine ? 'flex-end' : 'flex-start'};">
        <div style="max-width:min(80%, 640px); padding:.65rem .8rem; border-radius:12px; border:1px solid ${mine ? '#bfe3d1' : '#e5ece8'}; background:${mine ? '#edf9f3' : '#ffffff'};">
          <p style="white-space:pre-wrap; margin:0; color:#22352d;">${escapeHtml(m.conteudo || '')}</p>
          <p class="text-muted" style="margin:.35rem 0 0; font-size:.75rem; text-align:right;">${escapeHtml(formatDate(m.criadoEm))}</p>
        </div>
      </div>`;
  }).join('');

  list.scrollTop = list.scrollHeight;
}

function updateChatHeader(conversation) {
  const title = byId('chat-titulo');
  const subtitle = byId('chat-subtitle');
  const textarea = byId('mensagem');
  const sendBtn = byId('btn-send');

  if (!conversation) {
    title.textContent = 'Selecione uma conversa';
    subtitle.textContent = 'Suas mensagens aparecerão aqui.';
    textarea.disabled = true;
    sendBtn.disabled = true;
    return;
  }
  const other = conversation.outroUsuario || {};
  title.textContent = other.nome || 'Conversa';
  subtitle.textContent = `@${other.username || ''} • ${other.tipoPerfil || ''}`.trim();
  textarea.disabled = false;
  sendBtn.disabled = false;
}

async function loadConversations() {
  try {
    const data = await apiRequest('/chat/conversations', { auth: true });
    state.conversations = Array.isArray(data.items) ? data.items : [];

    // Se veio conversationId na URL e existe na lista, mantém; senão seleciona primeira
    if (!state.activeConversationId && state.conversations.length) {
      state.activeConversationId = state.conversations[0].id;
      setActiveConversationInUrl(state.activeConversationId);
    }
    if (state.activeConversationId && !state.conversations.some((c) => Number(c.id) === Number(state.activeConversationId))) {
      // conversa pode não estar mais visível (bloqueio etc.)
      state.activeConversationId = state.conversations[0]?.id || null;
      setActiveConversationInUrl(state.activeConversationId);
    }

    renderConversations();
    return state.conversations.find((c) => Number(c.id) === Number(state.activeConversationId)) || null;
  } catch (error) {
    if (error.status === 401) {
      clearAuthSession();
      window.location.href = '/login.html';
      return null;
    }
    setFeedback(error.message || 'Erro ao carregar conversas.', 'error');
    byId('conversations-list').innerHTML = '<p class="text-muted">Não foi possível carregar conversas.</p>';
    return null;
  }
}

async function loadMessages() {
  if (!state.activeConversationId) {
    state.messages = [];
    updateChatHeader(null);
    renderMessages();
    return;
  }
  if (state.loadingMessages) return;
  state.loadingMessages = true;
  try {
    const data = await apiRequest(`/chat/conversations/${encodeURIComponent(state.activeConversationId)}/messages?limit=50`, { auth: true });
    state.messages = Array.isArray(data.items) ? data.items : [];
    updateChatHeader(data.conversation || null);
    renderMessages();

    // Atualiza badge de não lidas na lista local
    state.conversations = state.conversations.map((c) => (
      Number(c.id) === Number(state.activeConversationId) ? { ...c, naoLidas: 0 } : c
    ));
    renderConversations();
  } catch (error) {
    if (error.status === 401) {
      clearAuthSession();
      window.location.href = '/login.html';
      return;
    }
    setFeedback(error.message || 'Erro ao carregar mensagens.', 'error');
  } finally {
    state.loadingMessages = false;
  }
}

async function sendMessage() {
  const textarea = byId('mensagem');
  const btn = byId('btn-send');
  const conteudo = textarea.value.trim();
  setMsgError('');
  setFeedback('', 'info');

  if (!state.activeConversationId) return;
  if (!conteudo) {
    setMsgError('Digite uma mensagem.');
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Enviando...';
  try {
    const result = await apiRequest(`/chat/conversations/${encodeURIComponent(state.activeConversationId)}/messages`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ conteudo }),
    });
    if (result?.message) {
      state.messages = [...state.messages, result.message];
      renderMessages();
    } else {
      await loadMessages();
    }
    textarea.value = '';
    await loadConversations(); // atualiza preview/ordem
    renderConversations();
  } catch (error) {
    if (error.status === 401) {
      clearAuthSession();
      window.location.href = '/login.html';
      return;
    }
    const detail = Array.isArray(error.details?.details) ? error.details.details[0]?.message : null;
    setMsgError(detail || '');
    setFeedback(error.message || 'Não foi possível enviar a mensagem.', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Enviar';
  }
}

function startPolling() {
  stopPolling();
  state.pollTimer = window.setInterval(async () => {
    if (!getToken()) return;
    // Atualiza mensagens da conversa ativa e lista (silencioso)
    try {
      if (state.activeConversationId) {
        const data = await apiRequest(`/chat/conversations/${encodeURIComponent(state.activeConversationId)}/messages?limit=50`, { auth: true });
        const next = Array.isArray(data.items) ? data.items : [];
        const prevLast = state.messages[state.messages.length - 1]?.id;
        const nextLast = next[next.length - 1]?.id;
        if (prevLast !== nextLast || next.length !== state.messages.length) {
          state.messages = next;
          updateChatHeader(data.conversation || null);
          renderMessages();
        }
      }
      const convData = await apiRequest('/chat/conversations', { auth: true });
      state.conversations = Array.isArray(convData.items) ? convData.items : [];
      renderConversations();
    } catch {
      // polling silencioso
    }
  }, 8000);
}

function stopPolling() {
  if (state.pollTimer) {
    window.clearInterval(state.pollTimer);
    state.pollTimer = null;
  }
}

async function init() {
  setYear();
  if (!getToken()) {
    window.location.href = '/login.html';
    return;
  }

  startUnreadBadgePolling();
  state.activeConversationId = getConversationIdFromUrl();

  byId('btn-refresh-conversations').addEventListener('click', async () => {
    await loadConversations();
    await loadMessages();
    await refreshUnreadBadge();
  });
  byId('btn-refresh-messages').addEventListener('click', async () => {
    await loadMessages();
    await refreshUnreadBadge();
  });
  byId('message-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    await sendMessage();
  });

  const active = await loadConversations();
  if (state.activeConversationId) {
    await loadMessages();
    await refreshUnreadBadge();
  } else {
    updateChatHeader(active);
    renderMessages();
  }

  startPolling();
  window.addEventListener('beforeunload', stopPolling);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
