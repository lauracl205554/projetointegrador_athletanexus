import { createHttpError } from './httpError.js';
import { isNonEmptyString, normalizeEmail, normalizeName, normalizeUsername } from './sanitize.js';

const ALLOWED_PROFILE_TYPES = ['atleta', 'treinador', 'olheiro', 'clube', 'admirador'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-z0-9_\.]{3,30}$/;
const TOPICOS_PERMITIDOS = new Set([
  'conteudo_educativo','treinos','jogadas','atletas_famosos','assuntos_atuais',
  'acessibilidade_esporte','saude','jogos_partidas','bastidores','nutricao','preparacao_fisica','peneiras_seletivas'
]);
const UF_SET = new Set(['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO']);

function asTrimmedString(value) {
  return String(value ?? '').trim();
}
function asOptionalString(value, maxLen) {
  const s = asTrimmedString(value);
  if (!s) return null;
  return s.slice(0, maxLen);
}
function asOptionalInt(value) {
  if (value === '' || value === null || value === undefined) return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return NaN;
  return Math.trunc(n);
}
function asOptionalDecimal(value) {
  if (value === '' || value === null || value === undefined) return null;
  const n = Number(String(value).replace(',', '.'));
  if (!Number.isFinite(n)) return NaN;
  return n;
}
function isValidDateString(value) {
  if (!value) return true;
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(value).getTime());
}
function isValidUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateRegisterPayload(payload) {
  const errors = [];
  const nome = normalizeName(payload?.nome);
  const username = normalizeUsername(payload?.username);
  const email = normalizeEmail(payload?.email);
  const senha = String(payload?.senha || '');
  const tipoPerfil = String(payload?.tipoPerfil || '').trim().toLowerCase();

  if (!isNonEmptyString(nome) || nome.length < 3) {
    errors.push({ field: 'nome', message: 'Nome deve ter pelo menos 3 caracteres.' });
  }
  if (!USERNAME_REGEX.test(username)) {
    errors.push({ field: 'username', message: 'Nome de usuário deve ter 3-30 caracteres (letras minúsculas, números, _ ou .).' });
  }
  if (!EMAIL_REGEX.test(email)) {
    errors.push({ field: 'email', message: 'E-mail inválido.' });
  }
  if (senha.length < 8) {
    errors.push({ field: 'senha', message: 'Senha deve ter pelo menos 8 caracteres.' });
  }
  if (!ALLOWED_PROFILE_TYPES.includes(tipoPerfil)) {
    errors.push({ field: 'tipoPerfil', message: 'Tipo de perfil inválido.' });
  }

  if (errors.length > 0) {
    throw createHttpError(400, 'Dados de cadastro inválidos.', errors);
  }

  return { nome, username, email, senha, tipoPerfil };
}

export function validateLoginPayload(payload) {
  const errors = [];
  const email = normalizeEmail(payload?.email);
  const senha = String(payload?.senha || '');

  if (!EMAIL_REGEX.test(email)) {
    errors.push({ field: 'email', message: 'E-mail inválido.' });
  }
  if (!senha) {
    errors.push({ field: 'senha', message: 'Senha é obrigatória.' });
  }

  if (errors.length > 0) {
    throw createHttpError(400, 'Dados de login inválidos.', errors);
  }

  return { email, senha };
}

export function getAllowedProfileTypes() {
  return [...ALLOWED_PROFILE_TYPES];
}

function normalizeKeyword(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .slice(0, 60);
}

export function validatePreferencesPayload(payload) {
  const src = (payload && typeof payload === 'object') ? payload : {};
  const errors = [];

  const topicosRaw = Array.isArray(src.topicos) ? src.topicos : [];
  const interessesRaw = Array.isArray(src.palavrasInteresse) ? src.palavrasInteresse : [];
  const ocultarRaw = Array.isArray(src.palavrasOcultar) ? src.palavrasOcultar : [];
  const modalidadesRaw = Array.isArray(src.modalidadesPreferidas) ? src.modalidadesPreferidas : [];

  if (topicosRaw.length > 20) errors.push({ field: 'preferencias.topicos', message: 'Máximo de 20 tópicos.' });
  if (interessesRaw.length > 20) errors.push({ field: 'preferencias.palavrasInteresse', message: 'Máximo de 20 palavras-chave.' });
  if (ocultarRaw.length > 20) errors.push({ field: 'preferencias.palavrasOcultar', message: 'Máximo de 20 palavras-chave.' });
  if (modalidadesRaw.length > 10) errors.push({ field: 'preferencias.modalidadesPreferidas', message: 'Máximo de 10 modalidades.' });

  const topicos = [...new Set(topicosRaw.map((t) => String(t || '').trim().toLowerCase()).filter(Boolean))];
  topicos.forEach((t) => {
    if (!TOPICOS_PERMITIDOS.has(t)) errors.push({ field: 'preferencias.topicos', message: `Tópico inválido: ${t}` });
  });

  const palavrasInteresse = [...new Set(interessesRaw.map(normalizeKeyword).filter(Boolean))];
  const palavrasOcultar = [...new Set(ocultarRaw.map(normalizeKeyword).filter(Boolean))];

  const modalidadesPreferidas = [...new Set(modalidadesRaw.map((id) => Number(id)).filter((n) => Number.isInteger(n) && n > 0))];
  if (modalidadesRaw.some((id) => id !== '' && id !== null && id !== undefined && (!Number.isInteger(Number(id)) || Number(id) <= 0))) {
    errors.push({ field: 'preferencias.modalidadesPreferidas', message: 'Modalidade preferida inválida.' });
  }

  if (errors.length > 0) {
    throw createHttpError(400, 'Preferências inválidas.', errors);
  }

  return { topicos, palavrasInteresse, palavrasOcultar, modalidadesPreferidas };
}

export function validateAthleteProfilePayload(payload) {
  const errors = [];
  const modalidadeId = asOptionalInt(payload?.modalidadeId);
  const dataNascimento = asOptionalString(payload?.dataNascimento, 10);
  const cidade = asOptionalString(payload?.cidade, 100);
  const estadoRaw = asOptionalString(payload?.estado, 2);
  const estado = estadoRaw ? estadoRaw.toUpperCase() : null;
  const bio = asOptionalString(payload?.bio, 2000);
  const posicaoPrincipal = asOptionalString(payload?.posicaoPrincipal, 80);
  const peDominanteRaw = asOptionalString(payload?.peDominante, 10);
  const peDominante = peDominanteRaw ? peDominanteRaw.toLowerCase() : null;
  const alturaCm = asOptionalInt(payload?.alturaCm);
  const pesoKg = asOptionalDecimal(payload?.pesoKg);
  const idade = asOptionalInt(payload?.idade);
  const tempoExperienciaAnos = asOptionalInt(payload?.tempoExperienciaAnos);
  const situacaoBuscaRaw = asOptionalString(payload?.situacaoBusca, 40);
  const situacaoBusca = situacaoBuscaRaw ? situacaoBuscaRaw.toLowerCase() : null;
  const objetivoEsportivo = asOptionalString(payload?.objetivoEsportivo, 1000);
  const qualificacoes = asOptionalString(payload?.qualificacoes, 2000);
  const disponivelParaTestes = Boolean(payload?.disponivelParaTestes);

  if (payload?.modalidadeId !== undefined && payload?.modalidadeId !== null && payload?.modalidadeId !== '' && (!Number.isInteger(modalidadeId) || modalidadeId <= 0)) {
    errors.push({ field: 'modalidadeId', message: 'Modalidade inválida.' });
  }
  if (dataNascimento && !isValidDateString(dataNascimento)) {
    errors.push({ field: 'dataNascimento', message: 'Data de nascimento inválida.' });
  }
  if (estado && !UF_SET.has(estado)) {
    errors.push({ field: 'estado', message: 'UF inválida.' });
  }
  if (peDominante && !['direito', 'esquerdo', 'ambos'].includes(peDominante)) {
    errors.push({ field: 'peDominante', message: 'Valor inválido para pé dominante.' });
  }
  if (payload?.alturaCm !== undefined && payload?.alturaCm !== null && payload?.alturaCm !== '' && (!Number.isInteger(alturaCm) || alturaCm < 80 || alturaCm > 250)) {
    errors.push({ field: 'alturaCm', message: 'Altura deve estar entre 80 e 250 cm.' });
  }
  if (payload?.pesoKg !== undefined && payload?.pesoKg !== null && payload?.pesoKg !== '' && (!Number.isFinite(pesoKg) || pesoKg < 20 || pesoKg > 250)) {
    errors.push({ field: 'pesoKg', message: 'Peso deve estar entre 20 e 250 kg.' });
  }
  if (payload?.idade !== undefined && payload?.idade !== null && payload?.idade !== '' && (!Number.isInteger(idade) || idade < 8 || idade > 80)) {
    errors.push({ field: 'idade', message: 'Idade deve estar entre 8 e 80 anos.' });
  }
  if (payload?.tempoExperienciaAnos !== undefined && payload?.tempoExperienciaAnos !== null && payload?.tempoExperienciaAnos !== '' && (!Number.isInteger(tempoExperienciaAnos) || tempoExperienciaAnos < 0 || tempoExperienciaAnos > 60)) {
    errors.push({ field: 'tempoExperienciaAnos', message: 'Tempo de experiência deve estar entre 0 e 60 anos.' });
  }
  if (situacaoBusca && !['nao_procurando', 'procurando_time', 'disponivel_contratacao', 'procurando_time_e_disponivel'].includes(situacaoBusca)) {
    errors.push({ field: 'situacaoBusca', message: 'Situação inválida.' });
  }

  const videos = Array.isArray(payload?.videos) ? payload.videos : [];
  const metricas = Array.isArray(payload?.metricas) ? payload.metricas : [];
  const valencias = Array.isArray(payload?.valencias) ? payload.valencias : [];
  const historico = Array.isArray(payload?.historico) ? payload.historico : [];

  if (videos.length > 10) errors.push({ field: 'videos', message: 'Máximo de 10 vídeos.' });
  if (metricas.length > 20) errors.push({ field: 'metricas', message: 'Máximo de 20 métricas.' });
  if (valencias.length > 30) errors.push({ field: 'valencias', message: 'Máximo de 30 valências.' });
  if (historico.length > 20) errors.push({ field: 'historico', message: 'Máximo de 20 itens de histórico.' });

  const normalizedVideos = videos.map((v, i) => {
    const titulo = asOptionalString(v?.titulo, 120);
    const url = asTrimmedString(v?.url);
    const tipo = asOptionalString(v?.tipo, 20)?.toLowerCase() || 'destaque';
    const plataforma = asOptionalString(v?.plataforma, 40);
    const publicadoEm = asOptionalString(v?.publicadoEm, 10);
    if (!titulo) errors.push({ field: `videos.${i}.titulo`, message: 'Título do vídeo é obrigatório.' });
    if (!url || !isValidUrl(url)) errors.push({ field: `videos.${i}.url`, message: 'URL do vídeo inválida.' });
    if (!['destaque','jogo','treino','outro'].includes(tipo)) errors.push({ field: `videos.${i}.tipo`, message: 'Tipo de vídeo inválido.' });
    if (publicadoEm && !isValidDateString(publicadoEm)) errors.push({ field: `videos.${i}.publicadoEm`, message: 'Data inválida.' });
    return { titulo, url, plataforma, tipo, publicadoEm };
  }).filter(v => v.titulo && v.url);

  const normalizedMetricas = metricas.map((m, i) => {
    const nomeMetrica = asOptionalString(m?.nomeMetrica, 80);
    const valor = asOptionalDecimal(m?.valor);
    const unidade = asOptionalString(m?.unidade, 20);
    const dataReferencia = asOptionalString(m?.dataReferencia, 10);
    const observacao = asOptionalString(m?.observacao, 255);
    if (!nomeMetrica) errors.push({ field: `metricas.${i}.nomeMetrica`, message: 'Nome da métrica é obrigatório.' });
    if (!Number.isFinite(valor)) errors.push({ field: `metricas.${i}.valor`, message: 'Valor da métrica inválido.' });
    if (!unidade) errors.push({ field: `metricas.${i}.unidade`, message: 'Unidade é obrigatória.' });
    if (dataReferencia && !isValidDateString(dataReferencia)) errors.push({ field: `metricas.${i}.dataReferencia`, message: 'Data inválida.' });
    return { nomeMetrica, valor, unidade, dataReferencia, observacao };
  }).filter(m => m.nomeMetrica && m.unidade && Number.isFinite(m.valor));

  const normalizedValencias = valencias.map((v, i) => {
    const tipo = (asOptionalString(v?.tipo, 20) || 'tecnica').toLowerCase();
    const nome = asOptionalString(v?.nome, 80);
    const nivelRaw = asOptionalString(v?.nivel, 20);
    const nivel = nivelRaw ? nivelRaw.toLowerCase() : null;
    if (!nome) errors.push({ field: `valencias.${i}.nome`, message: 'Nome da valência é obrigatório.' });
    if (!['tecnica','fisica','mental','comportamental','tatica'].includes(tipo)) errors.push({ field: `valencias.${i}.tipo`, message: 'Tipo de valência inválido.' });
    if (nivel && !['iniciante','intermediario','avancado'].includes(nivel)) errors.push({ field: `valencias.${i}.nivel`, message: 'Nível inválido.' });
    return { tipo, nome, nivel };
  }).filter(v => v.nome);

  const normalizedHistorico = historico.map((h, i) => {
    const organizacao = asOptionalString(h?.organizacao, 140);
    const modalidadeIdHist = asOptionalInt(h?.modalidadeId);
    const categoria = asOptionalString(h?.categoria, 60);
    const posicao = asOptionalString(h?.posicao, 80);
    const inicioEm = asOptionalString(h?.inicioEm, 10);
    const fimEm = asOptionalString(h?.fimEm, 10);
    const descricao = asOptionalString(h?.descricao, 1000);
    if (!organizacao) errors.push({ field: `historico.${i}.organizacao`, message: 'Organização é obrigatória.' });
    if (h?.modalidadeId !== undefined && h?.modalidadeId !== null && h?.modalidadeId !== '' && (!Number.isInteger(modalidadeIdHist) || modalidadeIdHist <= 0)) {
      errors.push({ field: `historico.${i}.modalidadeId`, message: 'Modalidade inválida.' });
    }
    if (inicioEm && !isValidDateString(inicioEm)) errors.push({ field: `historico.${i}.inicioEm`, message: 'Data inválida.' });
    if (fimEm && !isValidDateString(fimEm)) errors.push({ field: `historico.${i}.fimEm`, message: 'Data inválida.' });
    return { organizacao, modalidadeId: modalidadeIdHist, categoria, posicao, inicioEm, fimEm, descricao };
  }).filter(h => h.organizacao);

  if (errors.length > 0) {
    throw createHttpError(400, 'Dados do perfil inválidos.', errors);
  }

  return {
    modalidadeId: Number.isInteger(modalidadeId) && modalidadeId > 0 ? modalidadeId : null,
    dataNascimento,
    idade: Number.isInteger(idade) ? idade : null,
    cidade,
    estado,
    bio,
    posicaoPrincipal,
    peDominante,
    alturaCm: Number.isInteger(alturaCm) ? alturaCm : null,
    pesoKg: Number.isFinite(pesoKg) ? pesoKg : null,
    tempoExperienciaAnos: Number.isInteger(tempoExperienciaAnos) ? tempoExperienciaAnos : null,
    objetivoEsportivo,
    qualificacoes,
    disponivelParaTestes,
    situacaoBusca,
    videos: normalizedVideos,
    metricas: normalizedMetricas,
    valencias: normalizedValencias,
    historico: normalizedHistorico
  };
}
