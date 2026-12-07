import '../styles/main.css';
import { apiRequest } from './api.js';
import { clearAuthSession, getStoredUser, getToken } from './auth-storage.js';
import { applyApiFieldErrors, clearFormErrors, showFormFeedback } from './form-utils.js';
import { startUnreadBadgePolling } from './notifications-ui.js';

function byId(id) { return document.getElementById(id); }
function setYear() { const el = byId('ano-atual'); if (el) el.textContent = String(new Date().getFullYear()); }
function value(id) { return byId(id)?.value ?? ''; }
function setValue(id, v) { const el = byId(id); if (el) el.value = v ?? ''; }
function setChecked(id, v) { const el = byId(id); if (el) el.checked = Boolean(v); }

function requireSession() {
  const token = getToken();
  const user = getStoredUser();
  if (!token || !user) {
    window.location.href = '/login.html';
    return null;
  }
  return { token, user };
}

function showPageFeedback(message, type = 'info') {
  showFormFeedback(byId('page-feedback'), message, type);
}

function fillUserHeader(user) {
  const chip = byId('user-chip');
  if (chip) chip.textContent = `${user.nome} (${user.tipoPerfil})`;
  setValue('nome', user.nome || '');
}

function populateModalidades(modalidades, selectedId) {
  const select = byId('modalidadeId');
  if (!select) return;
  modalidades.forEach((m) => {
    const opt = document.createElement('option');
    opt.value = String(m.id);
    opt.textContent = m.nome;
    select.appendChild(opt);
  });
  if (selectedId) select.value = String(selectedId);
}

function createRemoveButton() {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn--ghost btn--small repeat-item__remove';
  btn.textContent = 'Remover';
  btn.addEventListener('click', () => btn.closest('.repeat-item')?.remove());
  return btn;
}

function addValenciaItem(data = {}) {
  const wrap = byId('valencias-list');
  const el = document.createElement('div');
  el.className = 'repeat-item';
  el.innerHTML = `
    <div class="repeat-grid repeat-grid--valencia">
      <label class="field"><span class="field__label">Tipo</span>
        <select class="field__input" data-name="tipo">
          <option value="tecnica">Técnica</option>
          <option value="fisica">Física</option>
          <option value="tatica">Tática</option>
          <option value="mental">Mental</option>
          <option value="comportamental">Comportamental</option>
        </select>
      </label>
      <label class="field"><span class="field__label">Nome</span>
        <input class="field__input" data-name="nome" type="text" placeholder="Ex.: Velocidade, Passe, Salto" />
      </label>
      <label class="field"><span class="field__label">Nível</span>
        <select class="field__input" data-name="nivel">
          <option value="">Não informado</option>
          <option value="iniciante">Iniciante</option>
          <option value="intermediario">Intermediário</option>
          <option value="avancado">Avançado</option>
        </select>
      </label>
    </div>`;
  el.querySelector('[data-name="tipo"]').value = data.tipo || 'tecnica';
  el.querySelector('[data-name="nome"]').value = data.nome || '';
  el.querySelector('[data-name="nivel"]').value = data.nivel || '';
  el.appendChild(createRemoveButton());
  wrap.appendChild(el);
}

function addMetricaItem(data = {}) {
  const wrap = byId('metricas-list');
  const el = document.createElement('div');
  el.className = 'repeat-item';
  el.innerHTML = `
    <div class="repeat-grid repeat-grid--metrica">
      <label class="field"><span class="field__label">Métrica</span><input class="field__input" data-name="nomeMetrica" type="text" placeholder="Ex.: 100m" /></label>
      <label class="field"><span class="field__label">Valor</span><input class="field__input" data-name="valor" type="number" step="0.01" placeholder="11.2" /></label>
      <label class="field"><span class="field__label">Unidade</span><input class="field__input" data-name="unidade" type="text" placeholder="s, kg, cm, gols" /></label>
      <label class="field"><span class="field__label">Data ref.</span><input class="field__input" data-name="dataReferencia" type="date" /></label>
      <label class="field field--full"><span class="field__label">Observação</span><input class="field__input" data-name="observacao" type="text" placeholder="Contexto do teste/competição" /></label>
    </div>`;
  el.querySelector('[data-name="nomeMetrica"]').value = data.nomeMetrica || '';
  el.querySelector('[data-name="valor"]').value = data.valor ?? '';
  el.querySelector('[data-name="unidade"]').value = data.unidade || '';
  el.querySelector('[data-name="dataReferencia"]').value = (data.dataReferencia || '').slice(0, 10);
  el.querySelector('[data-name="observacao"]').value = data.observacao || '';
  el.appendChild(createRemoveButton());
  wrap.appendChild(el);
}

function addVideoItem(data = {}) {
  const wrap = byId('videos-list');
  const el = document.createElement('div');
  el.className = 'repeat-item';
  el.innerHTML = `
    <div class="repeat-grid repeat-grid--video">
      <label class="field"><span class="field__label">Título</span><input class="field__input" data-name="titulo" type="text" placeholder="Lances - 2026" /></label>
      <label class="field"><span class="field__label">URL</span><input class="field__input" data-name="url" type="url" placeholder="https://..." /></label>
      <label class="field"><span class="field__label">Tipo</span>
        <select class="field__input" data-name="tipo">
          <option value="destaque">Destaque</option>
          <option value="jogo">Jogo</option>
          <option value="treino">Treino</option>
          <option value="outro">Outro</option>
        </select>
      </label>
      <label class="field"><span class="field__label">Plataforma</span><input class="field__input" data-name="plataforma" type="text" placeholder="YouTube" /></label>
    </div>`;
  el.querySelector('[data-name="titulo"]').value = data.titulo || '';
  el.querySelector('[data-name="url"]').value = data.url || '';
  el.querySelector('[data-name="tipo"]').value = data.tipo || 'destaque';
  el.querySelector('[data-name="plataforma"]').value = data.plataforma || '';
  el.appendChild(createRemoveButton());
  wrap.appendChild(el);
}

function addHistoricoItem(data = {}) {
  const wrap = byId('historico-list');
  const el = document.createElement('div');
  el.className = 'repeat-item';
  el.innerHTML = `
    <div class="repeat-grid repeat-grid--historico">
      <label class="field"><span class="field__label">Organização/Clube</span><input class="field__input" data-name="organizacao" type="text" placeholder="Ex.: Clube Horizonte" /></label>
      <label class="field"><span class="field__label">Categoria</span><input class="field__input" data-name="categoria" type="text" placeholder="Sub-17" /></label>
      <label class="field"><span class="field__label">Posição</span><input class="field__input" data-name="posicao" type="text" placeholder="Ala" /></label>
      <label class="field"><span class="field__label">Início</span><input class="field__input" data-name="inicioEm" type="date" /></label>
      <label class="field"><span class="field__label">Fim</span><input class="field__input" data-name="fimEm" type="date" /></label>
      <label class="field field--full"><span class="field__label">Descrição</span><input class="field__input" data-name="descricao" type="text" placeholder="Resumo da atuação" /></label>
    </div>`;
  el.querySelector('[data-name="organizacao"]').value = data.organizacao || '';
  el.querySelector('[data-name="categoria"]').value = data.categoria || '';
  el.querySelector('[data-name="posicao"]').value = data.posicao || '';
  el.querySelector('[data-name="inicioEm"]').value = (data.inicioEm || '').slice(0, 10);
  el.querySelector('[data-name="fimEm"]').value = (data.fimEm || '').slice(0, 10);
  el.querySelector('[data-name="descricao"]').value = data.descricao || '';
  el.appendChild(createRemoveButton());
  wrap.appendChild(el);
}

function collectRepeatItems(containerId, mapper) {
  const container = byId(containerId);
  return Array.from(container.querySelectorAll('.repeat-item')).map(mapper);
}

function collectFormPayload() {
  return {
    modalidadeId: value('modalidadeId') ? Number(value('modalidadeId')) : null,
    dataNascimento: value('dataNascimento') || null,
    idade: value('idade') ? Number(value('idade')) : null,
    cidade: value('cidade').trim() || null,
    estado: value('estado').trim().toUpperCase() || null,
    bio: value('bio').trim() || null,
    posicaoPrincipal: value('posicaoPrincipal').trim() || null,
    peDominante: value('peDominante') || null,
    alturaCm: value('alturaCm') ? Number(value('alturaCm')) : null,
    pesoKg: value('pesoKg') ? Number(value('pesoKg')) : null,
    tempoExperienciaAnos: value('tempoExperienciaAnos') ? Number(value('tempoExperienciaAnos')) : null,
    objetivoEsportivo: value('objetivoEsportivo').trim() || null,
    qualificacoes: value('qualificacoes').trim() || null,
    disponivelParaTestes: byId('disponivelParaTestes').checked,
    situacaoBusca: value('situacaoBusca') || null,
    valencias: collectRepeatItems('valencias-list', (el) => ({
      tipo: el.querySelector('[data-name="tipo"]').value,
      nome: el.querySelector('[data-name="nome"]').value.trim(),
      nivel: el.querySelector('[data-name="nivel"]').value || null
    })).filter(v => v.nome),
    metricas: collectRepeatItems('metricas-list', (el) => ({
      nomeMetrica: el.querySelector('[data-name="nomeMetrica"]').value.trim(),
      valor: el.querySelector('[data-name="valor"]').value,
      unidade: el.querySelector('[data-name="unidade"]').value.trim(),
      dataReferencia: el.querySelector('[data-name="dataReferencia"]').value || null,
      observacao: el.querySelector('[data-name="observacao"]').value.trim() || null
    })).filter(m => m.nomeMetrica && m.unidade && m.valor !== ''),
    videos: collectRepeatItems('videos-list', (el) => ({
      titulo: el.querySelector('[data-name="titulo"]').value.trim(),
      url: el.querySelector('[data-name="url"]').value.trim(),
      tipo: el.querySelector('[data-name="tipo"]').value,
      plataforma: el.querySelector('[data-name="plataforma"]').value.trim() || null
    })).filter(v => v.titulo && v.url),
    historico: collectRepeatItems('historico-list', (el) => ({
      organizacao: el.querySelector('[data-name="organizacao"]').value.trim(),
      categoria: el.querySelector('[data-name="categoria"]').value.trim() || null,
      posicao: el.querySelector('[data-name="posicao"]').value.trim() || null,
      inicioEm: el.querySelector('[data-name="inicioEm"]').value || null,
      fimEm: el.querySelector('[data-name="fimEm"]').value || null,
      descricao: el.querySelector('[data-name="descricao"]').value.trim() || null
    })).filter(h => h.organizacao)
  };
}

function fillProfile(profile) {
  if (!profile) return;
  setValue('modalidadeId', profile.modalidade?.id || '');
  setValue('dataNascimento', (profile.dataNascimento || '').slice(0, 10));
  setValue('idade', profile.idade ?? '');
  setValue('cidade', profile.cidade || '');
  setValue('estado', profile.estado || '');
  setValue('bio', profile.bio || '');
  setValue('posicaoPrincipal', profile.posicaoPrincipal || '');
  setValue('peDominante', profile.peDominante || '');
  setValue('alturaCm', profile.alturaCm ?? '');
  setValue('pesoKg', profile.pesoKg ?? '');
  setValue('tempoExperienciaAnos', profile.tempoExperienciaAnos ?? '');
  setValue('objetivoEsportivo', profile.objetivoEsportivo || '');
  setValue('qualificacoes', profile.qualificacoes || '');
  setChecked('disponivelParaTestes', profile.disponivelParaTestes !== false);
  setValue('situacaoBusca', profile.situacaoBusca || '');

  (profile.valencias || []).forEach(addValenciaItem);
  (profile.metricas || []).forEach(addMetricaItem);
  (profile.videos || []).forEach(addVideoItem);
  (profile.historico || []).forEach(addHistoricoItem);
}

function bindAddButtons() {
  byId('add-valencia').addEventListener('click', () => addValenciaItem());
  byId('add-metrica').addEventListener('click', () => addMetricaItem());
  byId('add-video').addEventListener('click', () => addVideoItem());
  byId('add-historico').addEventListener('click', () => addHistoricoItem());
}

async function loadPageData() {
  const [modalidadesRes, perfilRes] = await Promise.all([
    apiRequest('/modalidades'),
    apiRequest('/athletes/me', { auth: true })
  ]);

  populateModalidades(modalidadesRes.modalidades || [], perfilRes.profile?.modalidade?.id);
  fillProfile(perfilRes.profile);
  if (!perfilRes.profile) {
    // Começa com um item de exemplo para facilitar preenchimento.
    addValenciaItem({ tipo: 'tecnica', nome: '', nivel: '' });
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  clearFormErrors(form);
  const feedback = byId('save-feedback');
  showFormFeedback(feedback, '', 'info');
  const btn = byId('btn-salvar');
  btn.disabled = true;
  btn.textContent = 'Salvando...';

  try {
    const payload = collectFormPayload();
    const data = await apiRequest('/athletes/me', {
      method: 'PUT',
      auth: true,
      body: JSON.stringify(payload)
    });
    showFormFeedback(feedback, data.message || 'Perfil salvo com sucesso.', 'success');
    showPageFeedback('Perfil atualizado. Esses dados serão usados para buscas e conexões (RF2).', 'success');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (error) {
    applyApiFieldErrors(form, error.details);
    showFormFeedback(feedback, error.message || 'Não foi possível salvar o perfil.', 'error');
    showPageFeedback('Verifique os campos e tente novamente.', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Salvar perfil';
  }
}

function bindLogout() {
  byId('btn-logout').addEventListener('click', () => {
    clearAuthSession();
    window.location.href = '/login.html';
  });
}

async function init() {
  setYear();
  const session = requireSession();
  if (!session) return;

  fillUserHeader(session.user);
  bindAddButtons();
  bindLogout();
  startUnreadBadgePolling();
  byId('perfil-form').addEventListener('submit', handleSubmit);

  if (session.user.tipoPerfil !== 'atleta') {
    showPageFeedback('Esta página é do perfil de atleta (RF1). Seu tipo de perfil ainda não possui tela específica.', 'error');
    byId('perfil-form').querySelectorAll('input,select,textarea,button').forEach((el) => { if (el.id !== 'btn-logout') el.disabled = true; });
    return;
  }

  try {
    await loadPageData();
  } catch (error) {
    if (error.status === 401) {
      clearAuthSession();
      window.location.href = '/login.html';
      return;
    }
    showPageFeedback(error.message || 'Erro ao carregar perfil.', 'error');
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
