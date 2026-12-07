import '../styles/main.css';
import { apiRequest } from './api.js';
import { startUnreadBadgePolling } from './notifications-ui.js';
import { getToken } from './auth-storage.js';

function byId(id) { return document.getElementById(id); }
function setYear() { const el = byId('ano-atual'); if (el) el.textContent = String(new Date().getFullYear()); }

const state = { page: 1, limit: 9, totalPages: 1 };

function readFiltersFromForm() {
  const form = byId('busca-form');
  return {
    q: form.q.value.trim(),
    modalidadeId: form.modalidadeId.value,
    estado: form.estado.value.trim().toUpperCase(),
    cidade: form.cidade.value.trim(),
    posicao: form.posicao.value.trim(),
    valenciaTipo: form.valenciaTipo.value,
    valenciaNome: form.valenciaNome.value.trim()
  };
}

function buildQuery(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
  params.set('page', String(state.page));
  params.set('limit', String(state.limit));
  return params.toString();
}

function renderEmpty() {
  byId('results-list').innerHTML = `
    <div class="card empty-state">
      <h3>Nenhum atleta encontrado</h3>
      <p class="text-muted">Tente remover alguns filtros ou buscar por outro termo.</p>
    </div>`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderAthleteCard(item) {
  const local = [item.cidade, item.estado].filter(Boolean).join('/') || 'Local nÃ£o informado';
  const modalidade = item.modalidade?.nome || 'Modalidade nÃ£o informada';
  const objetivo = item.objetivoEsportivo ? escapeHtml(item.objetivoEsportivo) : 'Objetivo esportivo ainda nÃ£o preenchido.';
  const posicao = item.posicaoPrincipal ? escapeHtml(item.posicaoPrincipal) : 'PosiÃ§Ã£o nÃ£o informada';
  const valencias = (item.valencias || []).map(v => `<span class="tag">${escapeHtml(v.nome)}</span>`).join('') || '<span class="text-muted">Sem valÃªncias cadastradas</span>';
  const badge = item.disponivelParaTestes ? '<span class="badge badge--success">DisponÃ­vel para testes</span>' : '';

  return `
    <article class="card athlete-card">
      <div class="athlete-card__top">
        <div class="avatar" aria-hidden="true">${escapeHtml((item.nome || 'A').trim().charAt(0).toUpperCase())}</div>
        <div style="flex:1;">
          <h3 class="athlete-card__name">${escapeHtml(item.nome)}</h3>
          <p class="athlete-card__meta">${escapeHtml(modalidade)} â€¢ ${escapeHtml(posicao)}</p>
          <p class="athlete-card__meta">${escapeHtml(local)}</p>
        </div>
      </div>
      ${badge ? `<div style="margin: 0.5rem 0 0.75rem;">${badge}</div>` : ''}
      <p class="athlete-card__objective">${objetivo}</p>
      <div class="athlete-card__tags">${valencias}</div>
      <div class="athlete-card__actions">
        <a class="btn btn--secondary btn--small" href="/atleta.html?id=${encodeURIComponent(item.id)}">Ver perfil</a>
      </div>
    </article>`;
}

function renderResults(data) {
  const list = byId('results-list');
  const info = byId('results-info');
  const pageInfo = byId('page-info');
  const prev = byId('prev-page');
  const next = byId('next-page');

  const { items, pagination } = data;
  state.totalPages = pagination.totalPages || 1;
  info.textContent = `${pagination.total} atleta(s) encontrado(s)`;
  pageInfo.textContent = `PÃ¡gina ${pagination.page} de ${pagination.totalPages}`;

  if (!items || items.length === 0) {
    renderEmpty();
  } else {
    list.innerHTML = items.map(renderAthleteCard).join('');
  }

  prev.disabled = !pagination.hasPrev;
  next.disabled = !pagination.hasNext;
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
    // filtro de modalidade Ã© opcional; busca segue funcionando
  }
}

async function runSearch() {
  const feedback = byId('results-feedback');
  feedback.textContent = '';
  feedback.dataset.type = 'info';
  try {
    const filters = readFiltersFromForm();
    const qs = buildQuery(filters);
    // Envia auth quando existir token para aplicar regras de privacidade/bloqueio.
    const data = await apiRequest(`/athletes?${qs}`, { auth: true });
    renderResults(data);
  } catch (error) {
    byId('results-list').innerHTML = '';
    byId('results-info').textContent = 'NÃ£o foi possÃ­vel carregar os atletas.';
    feedback.textContent = error.message || 'Erro ao buscar atletas.';
    feedback.dataset.type = 'error';
  }
}

function bindEvents() {
  byId('busca-form').addEventListener('submit', (e) => {
    e.preventDefault();
    state.page = 1;
    runSearch();
  });

  byId('btn-limpar').addEventListener('click', () => {
    byId('busca-form').reset();
    state.page = 1;
    runSearch();
  });

  byId('prev-page').addEventListener('click', () => {
    if (state.page > 1) { state.page -= 1; runSearch(); }
  });
  byId('next-page').addEventListener('click', () => {
    if (state.page < state.totalPages) { state.page += 1; runSearch(); }
  });
}

async function init() {
  setYear();
  if (getToken()) startUnreadBadgePolling();
  bindEvents();
  await loadModalidades();
  await runSearch();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

