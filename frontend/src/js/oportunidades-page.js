import '../styles/main.css';
import { apiRequest } from './api.js';
import { getStoredUser, getToken } from './auth-storage.js';
import { startUnreadBadgePolling } from './notifications-ui.js';
import { applyApiFieldErrors, clearFormErrors, showFormFeedback } from './form-utils.js';

function byId(id) { return document.getElementById(id); }
function setYear() { const el = byId('ano-atual'); if (el) el.textContent = String(new Date().getFullYear()); }
function escapeHtml(str) {
  return String(str ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
}

const state = { page: 1, limit: 8, totalPages: 1 };

function readFilters() {
  const form = byId('filtros-form');
  return {
    q: form.q.value.trim(),
    modalidadeId: form.modalidadeId.value,
    estado: form.estado.value.trim().toUpperCase(),
    cidade: form.cidade.value.trim(),
    tipo: form.tipo.value,
    status: form.status.value,
  };
}

function buildQuery(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
  params.set('page', String(state.page));
  params.set('limit', String(state.limit));
  return params.toString();
}

function formatDate(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toLocaleDateString('pt-BR');
}

function statusBadge(status) {
  if (status === 'aberta') return '<span class="badge badge--success">Aberta</span>';
  if (status === 'encerrada') return '<span class="badge badge--warn">Encerrada</span>';
  return '<span class="badge badge--danger">Cancelada</span>';
}

function renderEmpty() {
  byId('results-list').innerHTML = `
    <div class="card empty-state">
      <h3>Nenhuma oportunidade encontrada</h3>
      <p class="text-muted">Tente ajustar os filtros ou volte mais tarde.</p>
    </div>`;
}

function renderOpportunityCard(item) {
  const local = [item.cidade, item.estado].filter(Boolean).join('/') || 'Local não informado';
  const modalidade = item.modalidade?.nome || 'Modalidade não informada';
  const periodo = [formatDate(item.dataInicio), formatDate(item.dataFim)].filter(Boolean).join(' até ');
  const autor = item.autor ? `${escapeHtml(item.autor.nome)} (@${escapeHtml(item.autor.username || '')})` : 'Autor';
  const link = item.linkContato ? `<a class="link" href="${escapeHtml(item.linkContato)}" target="_blank" rel="noopener noreferrer">Link de contato/inscrição</a>` : '';

  return `
    <article class="card athlete-card">
      <div style="display:flex; justify-content:space-between; gap:.75rem; align-items:flex-start; flex-wrap:wrap;">
        <div>
          <p class="eyebrow" style="margin-bottom:.35rem;">${escapeHtml(item.tipo || 'oportunidade')}</p>
          <h3 class="athlete-card__name">${escapeHtml(item.titulo)}</h3>
          <p class="athlete-card__meta">${escapeHtml(modalidade)} • ${escapeHtml(local)}</p>
        </div>
        <div>${statusBadge(item.status)}</div>
      </div>
      <p class="athlete-card__objective">${escapeHtml(item.descricao || '')}</p>
      ${item.requisitos ? `<p class="text-muted" style="font-size:.9rem;"><strong>Requisitos:</strong> ${escapeHtml(item.requisitos)}</p>` : ''}
      <div class="athlete-card__tags">
        ${item.publicoAlvo ? `<span class="tag">${escapeHtml(item.publicoAlvo)}</span>` : ''}
        ${periodo ? `<span class="tag">${escapeHtml(periodo)}</span>` : ''}
      </div>
      <p class="text-muted" style="font-size:.85rem;">Publicado por ${autor} (${escapeHtml(item.autor?.tipoPerfil || '')})</p>
      <div class="athlete-card__actions" style="display:flex; gap:.75rem; align-items:center; flex-wrap:wrap;">
        ${link}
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
  info.textContent = `${pagination.total} oportunidade(s) encontrada(s)`;
  pageInfo.textContent = `Página ${pagination.page} de ${pagination.totalPages}`;

  if (!items || items.length === 0) renderEmpty();
  else list.innerHTML = items.map(renderOpportunityCard).join('');

  prev.disabled = !pagination.hasPrev;
  next.disabled = !pagination.hasNext;
}

async function loadModalidades() {
  try {
    const data = await apiRequest('/modalidades');
    const selects = [byId('modalidadeId'), byId('modalidadePub')];
    (data.modalidades || []).forEach((m) => {
      selects.forEach((select) => {
        if (!select) return;
        const opt = document.createElement('option');
        opt.value = String(m.id);
        opt.textContent = m.nome;
        select.appendChild(opt);
      });
    });
  } catch {
    // segue sem modalidades
  }
}

async function runSearch() {
  const feedback = byId('page-feedback');
  feedback.textContent = '';
  feedback.dataset.type = 'info';
  try {
    const filters = readFilters();
    const data = await apiRequest(`/opportunities?${buildQuery(filters)}`);
    renderResults(data);
  } catch (error) {
    byId('results-list').innerHTML = '';
    byId('results-info').textContent = 'Não foi possível carregar as oportunidades.';
    feedback.textContent = error.message || 'Erro ao buscar oportunidades.';
    feedback.dataset.type = 'error';
  }
}

function setPublishAvailability() {
  const user = getStoredUser();
  const token = getToken();
  const hint = byId('publish-hint');
  const form = byId('publish-form');
  const btn = byId('btn-publicar');

  if (!token || !user) {
    hint.innerHTML = 'Para publicar, <a class="link" href="/login.html">entre na sua conta</a> como clube, treinador ou olheiro e envie a verificação.';
    btn.disabled = true;
    return;
  }

  if (!['clube', 'treinador', 'olheiro'].includes(user.tipoPerfil)) {
    hint.textContent = 'Seu perfil não publica oportunidades. Esta área é para clubes, treinadores e olheiros.';
    form.querySelectorAll('input,select,textarea,button').forEach((el) => { el.disabled = true; });
    return;
  }

  hint.innerHTML = `Publicando como <strong>${escapeHtml(user.nome)}</strong> (${escapeHtml(user.tipoPerfil)}). A verificação (CPF/CNPJ) é obrigatória para publicar. <a class="link" href="/verificacao.html">Enviar/Ver verificação</a>.`;
  btn.disabled = false;
}

function bindEvents() {
  byId('filtros-form').addEventListener('submit', (e) => {
    e.preventDefault();
    state.page = 1;
    runSearch();
  });
  byId('btn-limpar').addEventListener('click', () => {
    byId('filtros-form').reset();
    byId('status').value = 'aberta';
    state.page = 1;
    runSearch();
  });
  byId('prev-page').addEventListener('click', () => { if (state.page > 1) { state.page -= 1; runSearch(); } });
  byId('next-page').addEventListener('click', () => { if (state.page < state.totalPages) { state.page += 1; runSearch(); } });

  byId('publish-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const feedback = byId('publish-feedback');
    const btn = byId('btn-publicar');
    clearFormErrors(form);
    showFormFeedback(feedback, '', 'info');

    if (!getToken()) {
      showFormFeedback(feedback, 'Faça login para publicar uma oportunidade.', 'error');
      return;
    }

    const payload = {
      titulo: byId('titulo').value.trim(),
      descricao: byId('descricao').value.trim(),
      requisitos: byId('requisitos').value.trim() || null,
      tipo: byId('tipoPub').value,
      modalidadeId: byId('modalidadePub').value || null,
      publicoAlvo: byId('publicoAlvo').value.trim() || null,
      cidade: byId('cidadePub').value.trim() || null,
      estado: byId('estadoPub').value.trim().toUpperCase() || null,
      dataInicio: byId('dataInicio').value || null,
      dataFim: byId('dataFim').value || null,
      linkContato: byId('linkContato').value.trim() || null,
      status: 'aberta',
    };

    btn.disabled = true;
    btn.textContent = 'Publicando...';
    try {
      await apiRequest('/opportunities', {
        method: 'POST',
        auth: true,
        body: JSON.stringify(payload),
      });
      showFormFeedback(feedback, 'Oportunidade publicada com sucesso.', 'success');
      form.reset();
      state.page = 1;
      await runSearch();
    } catch (error) {
      applyApiFieldErrors(form, error.details);
      const details = error.details || {};
      if (details.code === 'VERIFICATION_REQUIRED') {
        showFormFeedback(feedback, `${error.message} `, 'error');
        // adiciona link
        feedback.innerHTML = `${escapeHtml(error.message)} <a class="link" href="/verificacao.html">Ir para verificação</a>.`;
        return;
      }
      if (error.status === 401) {
        showFormFeedback(feedback, 'Sessão expirada. Faça login novamente.', 'error');
      } else {
        showFormFeedback(feedback, error.message || 'Não foi possível publicar.', 'error');
      }
    } finally {
      btn.disabled = false;
      btn.textContent = 'Publicar oportunidade';
    }
  });
}

async function init() {
  setYear();
  if (getToken()) startUnreadBadgePolling();
  setPublishAvailability();
  bindEvents();
  await loadModalidades();
  await runSearch();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
