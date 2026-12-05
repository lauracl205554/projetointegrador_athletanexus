import '../styles/main.css';
import { apiRequest } from './api.js';

function byId(id) { return document.getElementById(id); }
function setYear() { const el = byId('ano-atual'); if (el) el.textContent = String(new Date().getFullYear()); }

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function textOrDash(value) { return value ? escapeHtml(value) : '-'; }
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

async function init() {
  setYear();
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  if (!id) {
    setFeedback('ID do atleta não informado.', 'error');
    return;
  }

  try {
    const data = await apiRequest(`/athletes/${encodeURIComponent(id)}`);
    renderProfile(data.profile);
  } catch (error) {
    setFeedback(error.message || 'Não foi possível carregar o perfil.', 'error');
    byId('profile-name').textContent = 'Perfil não encontrado';
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
