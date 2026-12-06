import { createHttpError } from '../utils/httpError.js';
import { findUserById } from '../repositories/userRepository.js';
import { assertUserCanActAsRecruiterOrPublisher } from './verificationService.js';
import {
  createOpportunity,
  findOpportunityById,
  listOpportunities,
  listOpportunitiesByAuthor,
  updateOpportunityStatus,
} from '../repositories/opportunityRepository.js';

const TIPOS = new Set(['seletiva', 'peneira', 'vaga', 'competicao', 'outro']);
const STATUS = new Set(['aberta', 'encerrada', 'cancelada']);
const UF_SET = new Set(['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO']);
const ALLOWED_PUBLISHERS = new Set(['clube', 'treinador', 'olheiro']);

function mapDbError(error) {
  if (error && (error.code === 'ECONNREFUSED' || error.code === 'ER_ACCESS_DENIED_ERROR' || error.code === 'ENOTFOUND')) {
    return createHttpError(503, 'Banco de dados indisponível. Verifique a configuração do MySQL.', { code: error.code });
  }
  if (error && error.code === 'ER_NO_SUCH_TABLE') {
    return createHttpError(503, 'Tabela de oportunidades não encontrada. Aplique as migrations do banco.', { code: error.code });
  }
  if (error && (error.code === 'ER_BAD_FIELD_ERROR' || error.code === 'ER_BAD_NULL_ERROR')) {
    return createHttpError(503, 'Estrutura da tabela de oportunidades desatualizada. Aplique a migration 009_oportunidades_rf3_ajustes.sql.', { code: error.code });
  }
  return error;
}

function asTrimmed(value) { return String(value ?? '').trim(); }
function asOptional(value, maxLen) {
  const v = asTrimmed(value);
  if (!v) return null;
  return v.slice(0, maxLen);
}
function parsePositiveInt(value, fallback = null) {
  if (value === '' || value === null || value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) return NaN;
  return n;
}
function isValidDateString(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00`).getTime());
}
function isValidUrl(value) {
  try { const u = new URL(value); return u.protocol === 'http:' || u.protocol === 'https:'; } catch { return false; }
}

function normalizeOpportunity(row) {
  if (!row) return null;
  return {
    id: row.id,
    autor: {
      id: row.autor_usuario_id,
      nome: row.autor_nome,
      username: row.autor_username,
      tipoPerfil: row.autor_tipo_perfil,
    },
    modalidade: row.modalidade_id ? { id: row.modalidade_id, nome: row.modalidade_nome } : null,
    titulo: row.titulo,
    descricao: row.descricao,
    requisitos: row.requisitos,
    tipo: row.tipo,
    publicoAlvo: row.publico_alvo,
    cidade: row.cidade,
    estado: row.estado,
    dataInicio: row.data_inicio,
    dataFim: row.data_fim,
    linkContato: row.link_contato,
    status: row.status,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  };
}

function validateOpportunityPayload(payload) {
  const errors = [];
  const titulo = asTrimmed(payload?.titulo);
  const descricao = asTrimmed(payload?.descricao);
  const requisitos = asOptional(payload?.requisitos, 4000);
  const tipo = asTrimmed(payload?.tipo).toLowerCase() || 'seletiva';
  const publicoAlvo = asOptional(payload?.publicoAlvo, 120);
  const cidade = asOptional(payload?.cidade, 100);
  const estadoRaw = asOptional(payload?.estado, 2);
  const estado = estadoRaw ? estadoRaw.toUpperCase() : null;
  const dataInicio = asOptional(payload?.dataInicio, 10);
  const dataFim = asOptional(payload?.dataFim, 10);
  const linkContato = asOptional(payload?.linkContato, 500);
  const modalidadeId = parsePositiveInt(payload?.modalidadeId, null);
  const status = asTrimmed(payload?.status).toLowerCase() || 'aberta';

  if (titulo.length < 5 || titulo.length > 160) errors.push({ field: 'titulo', message: 'Título deve ter entre 5 e 160 caracteres.' });
  if (descricao.length < 20 || descricao.length > 5000) errors.push({ field: 'descricao', message: 'Descrição deve ter entre 20 e 5000 caracteres.' });
  if (!TIPOS.has(tipo)) errors.push({ field: 'tipo', message: 'Tipo de oportunidade inválido.' });
  if (estado && !UF_SET.has(estado)) errors.push({ field: 'estado', message: 'UF inválida.' });
  if (dataInicio && !isValidDateString(dataInicio)) errors.push({ field: 'dataInicio', message: 'Data de início inválida.' });
  if (dataFim && !isValidDateString(dataFim)) errors.push({ field: 'dataFim', message: 'Data de fim inválida.' });
  if (dataInicio && dataFim && dataFim < dataInicio) errors.push({ field: 'dataFim', message: 'Data final deve ser igual ou após a data inicial.' });
  if (linkContato && !isValidUrl(linkContato)) errors.push({ field: 'linkContato', message: 'Link de contato inválido (use http/https).' });
  if (payload?.modalidadeId !== undefined && payload?.modalidadeId !== null && payload?.modalidadeId !== '' && (!Number.isInteger(modalidadeId) || modalidadeId <= 0)) {
    errors.push({ field: 'modalidadeId', message: 'Modalidade inválida.' });
  }
  if (!STATUS.has(status)) errors.push({ field: 'status', message: 'Status inválido.' });

  if (errors.length > 0) throw createHttpError(400, 'Dados da oportunidade inválidos.', errors);

  return {
    titulo, descricao, requisitos, tipo, publicoAlvo, cidade, estado,
    dataInicio, dataFim, linkContato,
    modalidadeId: Number.isInteger(modalidadeId) && modalidadeId > 0 ? modalidadeId : null,
    status,
  };
}

function parseFilters(queryParams) {
  const page = Math.max(1, Number.parseInt(queryParams.page, 10) || 1);
  const limit = Math.min(30, Math.max(1, Number.parseInt(queryParams.limit, 10) || 10));
  const offset = (page - 1) * limit;
  const modalidadeId = parsePositiveInt(queryParams.modalidadeId, null);
  const estado = asOptional(queryParams.estado, 2)?.toUpperCase() || null;
  const cidade = asOptional(queryParams.cidade, 100);
  const tipo = asOptional(queryParams.tipo, 20)?.toLowerCase() || null;
  const q = asOptional(queryParams.q, 120);
  const status = asOptional(queryParams.status, 20)?.toLowerCase() || 'aberta';

  if (estado && !UF_SET.has(estado)) throw createHttpError(400, 'Filtro inválido.', [{ field: 'estado', message: 'UF inválida.' }]);
  if (tipo && !TIPOS.has(tipo)) throw createHttpError(400, 'Filtro inválido.', [{ field: 'tipo', message: 'Tipo inválido.' }]);
  if (status && !STATUS.has(status) && status !== 'todas') throw createHttpError(400, 'Filtro inválido.', [{ field: 'status', message: 'Status inválido.' }]);
  if (queryParams.modalidadeId && (!Number.isInteger(modalidadeId) || modalidadeId <= 0)) {
    throw createHttpError(400, 'Filtro inválido.', [{ field: 'modalidadeId', message: 'Modalidade inválida.' }]);
  }

  return { page, limit, offset, modalidadeId, estado, cidade, tipo, q, status: status === 'todas' ? null : status };
}

export async function createOpportunityForUser(userId, payload) {
  try {
    const user = await findUserById(userId);
    if (!user || !user.ativo) throw createHttpError(401, 'Usuário não autenticado.');
    if (!ALLOWED_PUBLISHERS.has(user.tipo_perfil)) {
      throw createHttpError(403, 'Apenas clubes, treinadores e olheiros podem publicar oportunidades.');
    }

    // Verificação obrigatória para atuar/publicar
    await assertUserCanActAsRecruiterOrPublisher(userId);

    const data = validateOpportunityPayload(payload);
    const created = await createOpportunity({ ...data, autorUsuarioId: userId });
    return { opportunity: normalizeOpportunity(created) };
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function getOpportunityById(idParam) {
  try {
    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) throw createHttpError(400, 'ID de oportunidade inválido.');
    const row = await findOpportunityById(id);
    if (!row) throw createHttpError(404, 'Oportunidade não encontrada.');
    return { opportunity: normalizeOpportunity(row) };
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function searchOpportunities(queryParams) {
  try {
    const filters = parseFilters(queryParams);
    const { items, total } = await listOpportunities(filters);
    const totalPages = Math.max(1, Math.ceil(total / filters.limit));
    return {
      items: items.map(normalizeOpportunity),
      pagination: {
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages,
        hasNext: filters.page < totalPages,
        hasPrev: filters.page > 1,
      },
      filters: {
        q: filters.q, modalidadeId: filters.modalidadeId, estado: filters.estado,
        cidade: filters.cidade, tipo: filters.tipo, status: filters.status || 'todas'
      }
    };
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function listMyOpportunities(userId) {
  try {
    const user = await findUserById(userId);
    if (!user || !user.ativo) throw createHttpError(401, 'Usuário não autenticado.');
    const rows = await listOpportunitiesByAuthor(userId);
    return { items: rows.map(normalizeOpportunity) };
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function changeMyOpportunityStatus({ userId, opportunityId, status }) {
  try {
    const id = Number(opportunityId);
    if (!Number.isInteger(id) || id <= 0) throw createHttpError(400, 'ID de oportunidade inválido.');
    const normalizedStatus = asTrimmed(status).toLowerCase();
    if (!['aberta', 'encerrada', 'cancelada'].includes(normalizedStatus)) {
      throw createHttpError(400, 'Status inválido.');
    }
    const existing = await findOpportunityById(id);
    if (!existing) throw createHttpError(404, 'Oportunidade não encontrada.');
    if (Number(existing.autor_usuario_id) !== Number(userId)) {
      throw createHttpError(403, 'Você não pode alterar esta oportunidade.');
    }
    await updateOpportunityStatus({ id, autorUsuarioId: userId, status: normalizedStatus });
    const updated = await findOpportunityById(id);
    return { opportunity: normalizeOpportunity(updated) };
  } catch (error) {
    throw mapDbError(error);
  }
}
