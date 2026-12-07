import '../styles/main.css';
import { apiRequest } from './api.js';
import { getStoredUser, getToken } from './auth-storage.js';
import { startUnreadBadgePolling } from './notifications-ui.js';

function byId(id) { return document.getElementById(id); }
function setYear() { const el = byId('ano-atual'); if (el) el.textContent = String(new Date().getFullYear()); }

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function formatDate(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toLocaleDateString('pt-BR');
}

function setFeedback(message, type = 'info') {
  const el = byId('profile-feedback');
  el.textContent = message;
  el.dataset.type = type;
}

function setBlockFeedback(message, type = 'info') {
  const el = byId('block-feedback');
  if (!el) return;
  el.textContent = message;
  el.dataset.type = type;
}

function renderTags(container, items, renderItem, empty = 'Não informado') {
  if (!items || items.length === 0) {
    container.innerHTML = `<span class="text-muted">${escapeHtml(empty)}</span>`;
    return;
  }
  container.innerHTML = items.map(renderItem).join('');
}

function renderList(container, items, renderItem, empty = 'Não informado') {
  if (!items || items.length === 0) {
    container.innerHTML = `<li class="text-muted">${escapeHtml(empty)}</li>`;
    return;
  }
  container.innerHTML = items.map(renderItem).join('');
}

function renderProfile(p) {
  document.title = `${p.nome} | AthletaNexus`;
  byId('profile-avatar').textContent = (p.nome || 'A').trim().charAt(0).toUpperCase();
  byId('profile-name').textContent = p.nome || 'Atleta';
  const local = [p.cidade, p.estado].filter(Boolean).join('/');
  const modalidade = p.modalidade?.nome || 'Modalidade não informada';
  byId('profile-meta').textContent = `${modalidade}${p.posicaoPrincipal ? ' • ' + p.posicaoPrincipal : ''}${local ? ' • ' + local : ''}`;

  const badges = [];
  if (p.disponivelParaTestes) badges.push('<span class="badge badge--success">Disponível para testes</span>');
  if (p.modalidade?.nome) badges.push(`<span class="badge">${escapeHtml(p.modalidade.nome)}</span>`);
  byId('profile-badges').innerHTML = badges.join('');

  byId('profile-bio').textContent = p.bio || 'Sem bio informada.';
  byId('profile-objetivo').textContent = p.objetivoEsportivo || 'Objetivo não informado.';
  byId('profile-qualificacoes').textContent = p.qualificacoes || 'Não informado.';
  byId('p-modalidade').textContent = p.modalidade?.nome || '-';
  byId('p-posicao').textContent = p.posicaoPrincipal || '-';
  byId('p-local').textContent = local || '-';
  byId('p-idade').textContent = p.idade ? `${p.idade} anos` : '-';
  byId('p-altura').textContent = p.alturaCm ? `${p.alturaCm} cm` : '-';
  byId('p-peso').textContent = p.pesoKg ? `${p.pesoKg} kg` : '-';
  byId('p-experiencia').textContent = (p.tempoExperienciaAnos ?? null) !== null ? `${p.tempoExperienciaAnos} ano(s)` : '-';
  const situacaoMap = {
    nao_procurando: 'Não está procurando',
    procurando_time: 'Procurando time',
    disponivel_contratacao: 'Disponível para contratação',
    procurando_time_e_disponivel: 'Procurando time e disponível para contratação'
  };
  byId('p-situacao').textContent = situacaoMap[p.situacaoBusca] || '-';
  byId('p-pe').textContent = p.peDominante || '-';

  renderTags(byId('profile-valencias'), p.valencias, (v) => {
    const label = `${v.nome}${v.nivel ? ` (${v.nivel})` : ''}`;
    return `<span class="tag" title="${escapeHtml(v.tipo)}">${escapeHtml(label)}</span>`;
  }, 'Nenhuma valência cadastrada.');

  const metricas = byId('profile-metricas');
  if (!p.metricas || p.metricas.length === 0) {
    metricas.innerHTML = '<p class="text-muted">Nenhuma métrica cadastrada.</p>';
  } else {
    metricas.innerHTML = p.metricas.map(m => `
      <div class="mini-metric">
        <span class="mini-metric__label">${escapeHtml(m.nomeMetrica)}</span>
        <strong class="mini-metric__value">${escapeHtml(m.valor)} ${escapeHtml(m.unidade)}</strong>
      </div>`).join('');
  }

  renderList(byId('profile-videos'), p.videos, (v) => `
    <li class="simple-list__item">
      <div>
        <strong>${escapeHtml(v.titulo)}</strong>
        <span class="text-muted"> • ${escapeHtml(v.tipo || 'vídeo')}${v.plataforma ? ' • ' + escapeHtml(v.plataforma) : ''}</span>
      </div>
      <a class="link" href="${escapeHtml(v.url)}" target="_blank" rel="noopener noreferrer">Abrir vídeo</a>
    </li>
  `, 'Nenhum vídeo cadastrado.');

  renderList(byId('profile-historico'), p.historico, (h) => {
    const periodo = [formatDate(h.inicioEm), formatDate(h.fimEm)].filter(Boolean).join(' - ');
    const meta = [h.categoria, h.posicao, periodo].filter(Boolean).join(' • ');
    return `
      <li class="simple-list__item simple-list__item--stack">
        <strong>${escapeHtml(h.organizacao)}</strong>
        <span class="text-muted">${escapeHtml(meta || 'Sem detalhes adicionais')}</span>
        ${h.descricao ? `<span>${escapeHtml(h.descricao)}</span>` : ''}
      </li>`;
  }, 'Nenhum histórico cadastrado.');
}

function setBlockedProfileState(message) {
  setFeedback(message, 'error');
  byId('profile-name').textContent = 'Perfil indisponível';
  byId('profile-meta').textContent = '';
  byId('profile-badges').innerHTML = '';
  byId('profile-bio').textContent = '-';
  byId('profile-objetivo').textContent = '-';
  byId('profile-qualificacoes').textContent = '-';
  ['p-modalidade','p-posicao','p-local','p-idade','p-altura','p-peso','p-experiencia','p-situacao','p-pe'].forEach((id) => {
    const el = byId(id);
    if (el) el.textContent = '-';
  });
  renderTags(byId('profile-valencias'), [], () => '', 'Indisponível.');
  const metricas = byId('profile-metricas');
  if (metricas) metricas.innerHTML = '<p class="text-muted">Indisponível.</p>';
  renderList(byId('profile-videos'), [], () => '', 'Indisponível.');
  renderList(byId('profile-historico'), [], () => '', 'Indisponível.');
}

function setupAuthNav() {
  const token = getToken();
  const currentUser = getStoredUser();
  const navBlocks = byId('nav-blocks-link');
  const navMatches = byId('nav-matches-link');
  const navMessages = byId('nav-messages-link');
  const navNotifications = byId('nav-notifications-link');
  const navCta = byId('nav-cta');

  if (token && currentUser) {
    if (navBlocks) navBlocks.hidden = false;
    if (navMatches) navMatches.hidden = false;
    if (navMessages) navMessages.hidden = false;
    if (navNotifications) navNotifications.hidden = false;
    if (navCta) { navCta.textContent = 'Meu perfil'; navCta.href = '/perfil.html'; }
    startUnreadBadgePolling();
  }
}

async function loadBlockStatus(targetUserId) {
  const token = getToken();
  const currentUser = getStoredUser();
  const button = byId('btn-block-user');

  if (!token || !currentUser) {
    if (button) button.hidden = true;
    return { blockedByMe: false, blockedMe: false, canBlock: false };
  }
  if (Number(currentUser.id) === Number(targetUserId)) {
    if (button) button.hidden = true;
    return { blockedByMe: false, blockedMe: false, canBlock: false };
  }

  try {
    const status = await apiRequest(`/users/${encodeURIComponent(targetUserId)}/block-status`, { auth: true });
    if (button) {
      button.hidden = false;
      button.textContent = status.blockedByMe ? 'Desbloquear usuário' : 'Bloquear usuário';
      button.dataset.blocked = status.blockedByMe ? '1' : '0';
      button.className = status.blockedByMe ? 'btn btn--primary btn--small' : 'btn btn--secondary btn--small';
    }
    // Se houver bloqueio em qualquer direção, não oferece ação de interesse/mensagem.
    if (status.blockedByMe || status.blockedMe) {
      const interestBtn = byId('btn-interest');
      if (interestBtn) interestBtn.hidden = true;
      const msgBtn = byId('btn-message-user');
      if (msgBtn) msgBtn.hidden = true;
    }
    return { ...status, canBlock: true };
  } catch {
    if (button) button.hidden = true;
    return { blockedByMe: false, blockedMe: false, canBlock: false };
  }
}

function bindBlockAction(targetUserId) {
  const button = byId('btn-block-user');
  if (!button || button.dataset.bound === '1') return;
  button.dataset.bound = '1';

  button.addEventListener('click', async () => {
    const isBlocked = button.dataset.blocked === '1';
    const actionLabel = isBlocked ? 'desbloquear' : 'bloquear';
    const confirmed = window.confirm(`Tem certeza que deseja ${actionLabel} este usuário?`);
    if (!confirmed) return;

    button.disabled = true;
    setBlockFeedback(isBlocked ? 'Removendo bloqueio...' : 'Bloqueando usuário...', 'info');
    try {
      if (isBlocked) {
        await apiRequest(`/users/${encodeURIComponent(targetUserId)}/block`, { method: 'DELETE', auth: true });
        button.dataset.blocked = '0';
        button.textContent = 'Bloquear usuário';
        button.className = 'btn btn--secondary btn--small';
        setBlockFeedback('Usuário desbloqueado. Você pode voltar a ver este perfil.', 'success');
        window.setTimeout(() => window.location.reload(), 400);
      } else {
        await apiRequest(`/users/${encodeURIComponent(targetUserId)}/block`, { method: 'POST', auth: true });
        button.dataset.blocked = '1';
        button.textContent = 'Desbloquear usuário';
        button.className = 'btn btn--primary btn--small';
        setBlockFeedback('Usuário bloqueado. O perfil ficará indisponível para ambos enquanto o bloqueio existir.', 'success');
        const interestBtn = byId('btn-interest');
        if (interestBtn) interestBtn.hidden = true;
        const msgBtn = byId('btn-message-user');
        if (msgBtn) msgBtn.hidden = true;
        setBlockedProfileState('Você bloqueou este usuário. Desbloqueie para voltar a visualizar o perfil.');
      }
    } catch (error) {
      setBlockFeedback(error.message || 'Não foi possível atualizar o bloqueio.', 'error');
    } finally {
      button.disabled = false;
    }
  });
}

function setInterestButtonState(status) {
  const btn = byId('btn-interest');
  if (!btn) return;

  // status: null | 'pendente' | 'aceito' | 'recusado'
  if (!status) {
    btn.hidden = false;
    btn.disabled = false;
    btn.textContent = 'Demonstrar interesse';
    btn.className = 'btn btn--primary btn--small';
    return;
  }
  if (status === 'pendente') {
    btn.hidden = false;
    btn.disabled = true;
    btn.textContent = 'Interesse pendente';
    btn.className = 'btn btn--secondary btn--small';
    return;
  }
  if (status === 'aceito') {
    btn.hidden = false;
    btn.disabled = true;
    btn.textContent = 'Match confirmado';
    btn.className = 'btn btn--secondary btn--small';
    return;
  }
  if (status === 'recusado') {
    btn.hidden = false;
    btn.disabled = false;
    btn.textContent = 'Enviar interesse novamente';
    btn.className = 'btn btn--primary btn--small';
  }
}

async function loadInterestStatus(targetUserId) {
  const btn = byId('btn-interest');
  const currentUser = getStoredUser();
  const token = getToken();
  if (!btn) return;

  if (!token || !currentUser) { btn.hidden = true; return; }
  if (!['treinador', 'olheiro', 'clube'].includes(currentUser.tipoPerfil)) { btn.hidden = true; return; }
  if (Number(currentUser.id) === Number(targetUserId)) { btn.hidden = true; return; }

  try {
    const data = await apiRequest(`/matches/status?atletaUsuarioId=${encodeURIComponent(targetUserId)}`, { auth: true });
    if (!data || data.canSend === false && data.reason) {
      btn.hidden = true;
      return;
    }
    setInterestButtonState(data.status || null);
  } catch {
    // Se migration não aplicada ou erro, oculta para não confundir.
    btn.hidden = true;
  }
}

function bindInterestAction(targetUserId) {
  const btn = byId('btn-interest');
  if (!btn || btn.dataset.bound === '1') return;
  btn.dataset.bound = '1';

  btn.addEventListener('click', async () => {
    if (btn.disabled) return;
    const confirmed = window.confirm('Deseja demonstrar interesse neste atleta? Ele poderá aceitar ou recusar o match.');
    if (!confirmed) return;

    btn.disabled = true;
    const original = btn.textContent;
    btn.textContent = 'Enviando...';
    setBlockFeedback('Enviando interesse...', 'info');
    try {
      const result = await apiRequest('/matches/interests', {
        method: 'POST',
        auth: true,
        body: JSON.stringify({ atletaUsuarioId: Number(targetUserId) })
      });
      const status = result?.match?.status || 'pendente';
      setInterestButtonState(status);
      setBlockFeedback(result?.message || 'Interesse enviado com sucesso.', 'success');
    } catch (error) {
      btn.disabled = false;
      btn.textContent = original;
      const details = error.details || {};
      if (details.code === 'VERIFICATION_REQUIRED') {
        const el = byId('block-feedback');
        if (el) {
          el.dataset.type = 'error';
          el.innerHTML = `${escapeHtml(error.message)} <a class="link" href="/verificacao.html">Ir para verificação</a>.`;
        }
        return;
      }
      setBlockFeedback(error.message || 'Não foi possível enviar o interesse.', 'error');
    }
  });
}

function setupMessageButton(targetUserId, blockStatus) {
  const btn = byId('btn-message-user');
  if (!btn) return;
  const token = getToken();
  const currentUser = getStoredUser();
  if (!token || !currentUser) { btn.hidden = true; return; }
  if (Number(currentUser.id) === Number(targetUserId)) { btn.hidden = true; return; }
  if (blockStatus?.blockedByMe || blockStatus?.blockedMe) { btn.hidden = true; return; }
  btn.hidden = false;
}

function bindMessageAction(targetUserId) {
  const btn = byId('btn-message-user');
  if (!btn || btn.dataset.bound === '1') return;
  btn.dataset.bound = '1';

  btn.addEventListener('click', async () => {
    if (!getToken()) { window.location.href = '/login.html'; return; }
    btn.disabled = true;
    const original = btn.textContent;
    btn.textContent = 'Abrindo...';
    try {
      const result = await apiRequest('/chat/conversations/open', {
        method: 'POST',
        auth: true,
        body: JSON.stringify({ otherUserId: Number(targetUserId) }),
      });
      window.location.href = `/mensagens.html?conversationId=${encodeURIComponent(result.conversationId)}`;
    } catch (error) {
      btn.disabled = false;
      btn.textContent = original;
      setBlockFeedback(error.message || 'Não foi possível abrir o chat.', 'error');
    }
  });
}

async function init() {
  setYear();
  setupAuthNav();

  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  if (!id) {
    setFeedback('ID do atleta não informado.', 'error');
    return;
  }

  try {
    const data = await apiRequest(`/athletes/${encodeURIComponent(id)}`, { auth: true });
    renderProfile(data.profile);

    const targetUserId = data.profile?.usuarioId;
    if (targetUserId) {
      const blockStatus = await loadBlockStatus(targetUserId);
      bindBlockAction(targetUserId);
      setupMessageButton(targetUserId, blockStatus);
      bindMessageAction(targetUserId);
      if (!blockStatus.blockedByMe && !blockStatus.blockedMe) {
        await loadInterestStatus(targetUserId);
        bindInterestAction(targetUserId);
      }
    }
  } catch (error) {
    setBlockedProfileState(error.message || 'Não foi possível carregar o perfil.');
    const details = error.details || {};
    const targetUserId = details.usuarioId;

    if (error.status === 403 && targetUserId) {
      const status = { blockedByMe: Boolean(details.blockedByMe), blockedMe: Boolean(details.blockedMe) };
      const button = byId('btn-block-user');
      const token = getToken();
      const currentUser = getStoredUser();
      if (button && token && currentUser) {
        if (status.blockedByMe) {
          button.hidden = false;
          button.dataset.blocked = '1';
          button.textContent = 'Desbloquear usuário';
          button.className = 'btn btn--primary btn--small';
          bindBlockAction(targetUserId);
          setBlockFeedback('Você bloqueou este usuário. Você pode desbloquear para voltar a ver o perfil.', 'info');
        } else {
          button.hidden = true;
          setBlockFeedback('Este perfil não está disponível para visualização.', 'error');
        }
      }
      const interestBtn = byId('btn-interest');
      if (interestBtn) interestBtn.hidden = true;
      const msgBtn = byId('btn-message-user');
      if (msgBtn) msgBtn.hidden = true;
    } else if (error.status === 403) {
      setBlockFeedback('Este perfil não está disponível no momento.', 'error');
    }
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
