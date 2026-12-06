import '../styles/main.css';
import { apiRequest } from './api.js';
import { getStoredUser, getToken } from './auth-storage.js';
import { applyApiFieldErrors, clearFormErrors, showFormFeedback } from './form-utils.js';

function byId(id) { return document.getElementById(id); }
function setYear() { const el = byId('ano-atual'); if (el) el.textContent = String(new Date().getFullYear()); }
function escapeHtml(str) {
  return String(str ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
}
function formatDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('pt-BR');
}

const state = { page: 1, limit: 10, hasNext: false, items: [], loading: false };

function topicoLabel(value) {
  const map = {
    conteudo_educativo: 'Conteúdo educativo',
    treinos: 'Treinos',
    jogadas: 'Jogadas',
    atletas_famosos: 'Atletas famosos',
    assuntos_atuais: 'Assuntos atuais',
    acessibilidade_esporte: 'Acessibilidade no esporte',
    saude: 'Saúde',
    jogos_partidas: 'Jogos/partidas',
    bastidores: 'Bastidores',
    nutricao: 'Nutrição',
    preparacao_fisica: 'Preparação física',
    peneiras_seletivas: 'Peneiras/seletivas',
  };
  return map[value] || value;
}

function renderPostCard(post) {
  const autor = post.autor || {};
  const when = formatDate(post.criadoEm);
  const metaParts = [autor.tipoPerfil ? escapeHtml(autor.tipoPerfil) : null, when ? escapeHtml(when) : null].filter(Boolean);
  const tags = [];
  if (post.topico) tags.push(`<span class="tag">${escapeHtml(topicoLabel(post.topico))}</span>`);
  if (post.modalidade?.nome) tags.push(`<span class="tag">${escapeHtml(post.modalidade.nome)}</span>`);

  return `
    <article class="card athlete-card" data-post-id="${post.id}">
      <div style="display:flex; gap:.75rem; align-items:flex-start;">
        <div class="avatar" aria-hidden="true">${escapeHtml((autor.nome || 'U').trim().charAt(0).toUpperCase())}</div>
        <div style="flex:1; min-width:0;">
          <h3 class="athlete-card__name" style="margin-bottom:.1rem;">${escapeHtml(autor.nome || 'Usuário')}</h3>
          <p class="athlete-card__meta">@${escapeHtml(autor.username || '')}${metaParts.length ? ` • ${metaParts.join(' • ')}` : ''}</p>
        </div>
      </div>
      ${tags.length ? `<div class="athlete-card__tags" style="margin-top:.6rem;">${tags.join('')}</div>` : ''}
      <p style="white-space:pre-wrap; color:#2f3f37; margin-top:.5rem;">${escapeHtml(post.conteudo || '')}</p>
      <div style="display:flex; gap:.75rem; align-items:center; margin-top:.75rem; flex-wrap:wrap;">
        <button type="button" class="btn ${post.curtidoPorMim ? 'btn--primary' : 'btn--secondary'} btn--small" data-like-btn="${post.id}" aria-pressed="${post.curtidoPorMim ? 'true' : 'false'}">
          ${post.curtidoPorMim ? 'Curtido' : 'Curtir'} (${Number(post.curtidasCount || 0)})
        </button>
      </div>
    </article>`;
}

function renderFeed(reset = false) {
  const list = byId('feed-list');
  if (reset) list.innerHTML = '';

  if (!state.items.length) {
    list.innerHTML = `
      <div class="card empty-state">
        <h3>Nenhuma publicação ainda</h3>
        <p class="text-muted">Seja o primeiro a publicar algo para a comunidade.</p>
      </div>`;
    return;
  }

  list.innerHTML = state.items.map(renderPostCard).join('');
  bindLikeButtons();
}

function bindLikeButtons() {
  const token = getToken();
  byId('feed-list').querySelectorAll('[data-like-btn]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!token) {
        window.location.href = '/login.html';
        return;
      }
      const postId = Number(btn.getAttribute('data-like-btn'));
      btn.disabled = true;
      try {
        const result = await apiRequest(`/posts/${encodeURIComponent(postId)}/like`, { method: 'POST', auth: true });
        const updated = result.post;
        state.items = state.items.map((p) => (p.id === updated.id ? updated : p));
        renderFeed(true);
      } catch (error) {
        const fb = byId('feed-feedback');
        fb.textContent = error.message || 'Não foi possível curtir a publicação.';
        fb.dataset.type = 'error';
      } finally {
        btn.disabled = false;
      }
    });
  });
}

async function loadFeed({ reset = false } = {}) {
  if (state.loading) return;
  state.loading = true;
  const feedback = byId('feed-feedback');
  const info = byId('feed-info');
  const loadMoreBtn = byId('btn-load-more');
  feedback.textContent = '';
  feedback.dataset.type = 'info';
  loadMoreBtn.disabled = true;

  try {
    if (reset) {
      state.page = 1;
      state.items = [];
      state.hasNext = false;
    }
    const data = await apiRequest(`/posts?page=${state.page}&limit=${state.limit}`, { auth: true });
    const newItems = Array.isArray(data.items) ? data.items : [];
    state.items = reset ? newItems : [...state.items, ...newItems];
    state.hasNext = Boolean(data.pagination?.hasNext);
    info.textContent = data.personalized
      ? 'Feed personalizado com base nas suas preferências e bloqueios.'
      : 'Feed público. Entre na conta para personalização por preferências.';
    renderFeed(true);
    loadMoreBtn.style.display = state.hasNext ? 'inline-flex' : 'none';
  } catch (error) {
    feedback.textContent = error.message || 'Erro ao carregar o feed.';
    feedback.dataset.type = 'error';
    if (!state.items.length) byId('feed-list').innerHTML = '';
    info.textContent = 'Não foi possível carregar o feed.';
  } finally {
    state.loading = false;
    loadMoreBtn.disabled = false;
  }
}

async function loadModalidades() {
  try {
    const data = await apiRequest('/modalidades');
    const select = byId('modalidadeId');
    (data.modalidades || []).forEach((m) => {
      const opt = document.createElement('option');
      opt.value = String(m.id);
      opt.textContent = m.nome;
      select.appendChild(opt);
    });
  } catch {
    // opcional
  }
}

function setupAuthUI() {
  const token = getToken();
  const user = getStoredUser();
  const navAuth = byId('nav-auth-link');
  const subtitle = byId('feed-subtitle');
  const btn = byId('btn-publicar-post');

  if (token && user) {
    if (navAuth) { navAuth.textContent = 'Meu perfil'; navAuth.href = '/perfil.html'; }
    subtitle.textContent = 'Veja publicações da comunidade e compartilhe seus treinos, dicas e novidades.';
    btn.disabled = false;
  } else {
    if (navAuth) { navAuth.textContent = 'Entrar'; navAuth.href = '/login.html'; }
    subtitle.textContent = 'Veja publicações da comunidade. Entre para publicar, curtir e personalizar seu feed.';
    btn.textContent = 'Entrar para publicar';
  }
}

function bindForm() {
  const form = byId('post-form');
  const feedback = byId('post-feedback');
  const btn = byId('btn-publicar-post');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(form);
    showFormFeedback(feedback, '', 'info');

    if (!getToken()) {
      window.location.href = '/login.html';
      return;
    }

    const payload = {
      conteudo: byId('conteudo').value.trim(),
      topico: byId('topico').value || null,
      modalidadeId: byId('modalidadeId').value || null,
    };

    btn.disabled = true;
    btn.textContent = 'Publicando...';
    try {
      await apiRequest('/posts', {
        method: 'POST',
        auth: true,
        body: JSON.stringify(payload),
      });
      form.reset();
      showFormFeedback(feedback, 'Publicação criada com sucesso.', 'success');
      await loadFeed({ reset: true });
    } catch (error) {
      applyApiFieldErrors(form, error.details);
      showFormFeedback(feedback, error.message || 'Não foi possível publicar.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Publicar';
    }
  });
}

function bindLoadMore() {
  byId('btn-load-more').addEventListener('click', async () => {
    if (!state.hasNext || state.loading) return;
    state.page += 1;
    await loadFeed({ reset: false });
  });
}

async function init() {
  setYear();
  setupAuthUI();
  bindForm();
  bindLoadMore();
  await loadModalidades();
  await loadFeed({ reset: true });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
