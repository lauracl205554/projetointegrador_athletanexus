import { createHttpError } from '../utils/httpError.js';
import { searchAthletes, findPublicAthleteProfileById } from '../repositories/athleteSearchRepository.js';
import { listProfileHistorico, listProfileMetrics, listProfileValencias, listProfileVideos } from '../repositories/athleteProfileRepository.js';
import { findBlock } from '../repositories/blockRepository.js';

const UF_SET = new Set(['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO']);

function parsePositiveInt(value, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.trunc(n);
}

export function parseAthleteSearchFilters(queryParams) {
  const page = Math.max(1, parsePositiveInt(queryParams.page, 1));
  const limitRaw = parsePositiveInt(queryParams.limit, 10);
  const limit = Math.min(30, Math.max(1, limitRaw));
  const offset = (page - 1) * limit;

  const modalidadeId = queryParams.modalidadeId ? parsePositiveInt(queryParams.modalidadeId, null) : null;
  const estado = queryParams.estado ? String(queryParams.estado).trim().toUpperCase() : null;
  const cidade = queryParams.cidade ? String(queryParams.cidade).trim() : null;
  const posicao = queryParams.posicao ? String(queryParams.posicao).trim() : null;
  const valenciaTipo = queryParams.valenciaTipo ? String(queryParams.valenciaTipo).trim().toLowerCase() : null;
  const valenciaNome = queryParams.valenciaNome ? String(queryParams.valenciaNome).trim() : null;
  const q = queryParams.q ? String(queryParams.q).trim() : null;

  if (estado && !UF_SET.has(estado)) {
    throw createHttpError(400, 'Filtro inválido.', [{ field: 'estado', message: 'UF inválida.' }]);
  }
  if (valenciaTipo && !['tecnica','fisica','mental','comportamental','tatica'].includes(valenciaTipo)) {
    throw createHttpError(400, 'Filtro inválido.', [{ field: 'valenciaTipo', message: 'Tipo de valência inválido.' }]);
  }

  return { page, limit, offset, modalidadeId, estado, cidade, posicao, valenciaTipo, valenciaNome, q };
}

function mapDbError(error) {
  if (error && (error.code === 'ECONNREFUSED' || error.code === 'ER_ACCESS_DENIED_ERROR' || error.code === 'ENOTFOUND')) {
    return createHttpError(503, 'Banco de dados indisponível. Verifique a configuração do MySQL.', { code: error.code });
  }
  return error;
}

export async function searchAthleteProfiles(queryParams, viewerId = null) {
  const filters = parseAthleteSearchFilters(queryParams);
  try {
    const result = await searchAthletes(filters, viewerId);
    const totalPages = Math.max(1, Math.ceil(result.total / filters.limit));
    return {
      items: result.items,
      pagination: {
        page: filters.page,
        limit: filters.limit,
        total: result.total,
        totalPages,
        hasNext: filters.page < totalPages,
        hasPrev: filters.page > 1
      },
      filters: {
        modalidadeId: filters.modalidadeId,
        estado: filters.estado,
        cidade: filters.cidade,
        posicao: filters.posicao,
        valenciaTipo: filters.valenciaTipo,
        valenciaNome: filters.valenciaNome,
        q: filters.q
      }
    };
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function getPublicAthleteProfile(atletaId, viewerId = null) {
  const id = Number(atletaId);
  if (!Number.isInteger(id) || id <= 0) {
    throw createHttpError(400, 'ID de atleta inválido.');
  }
  try {
    const row = await findPublicAthleteProfileById(id);
    if (!row) throw createHttpError(404, 'Perfil de atleta não encontrado.');

    // Se viewer autenticado, bloqueia acesso quando houver bloqueio em qualquer direção.
    if (viewerId && viewerId !== row.usuario_id) {
      const [blockedByMe, blockedMe] = await Promise.all([
        findBlock(viewerId, row.usuario_id),
        findBlock(row.usuario_id, viewerId),
      ]);
      if (blockedMe) {
        throw createHttpError(403, 'Este perfil não está disponível.', { usuarioId: row.usuario_id, blockedByMe: false, blockedMe: true });
      }
      if (blockedByMe) {
        throw createHttpError(403, 'Você bloqueou este usuário. Desbloqueie para ver o perfil.', { usuarioId: row.usuario_id, blockedByMe: true, blockedMe: false });
      }
    }

    const [videos, metricas, valencias, historico] = await Promise.all([
      listProfileVideos(row.id),
      listProfileMetrics(row.id),
      listProfileValencias(row.id),
      listProfileHistorico(row.id)
    ]);

    return {
      id: row.id,
      usuarioId: row.usuario_id,
      nome: row.nome,
      modalidade: row.modalidade_id ? { id: row.modalidade_id, nome: row.modalidade_nome, slug: row.modalidade_slug } : null,
      dataNascimento: row.data_nascimento,
      idade: row.idade,
      cidade: row.cidade,
      estado: row.estado,
      bio: row.bio,
      posicaoPrincipal: row.posicao_principal,
      peDominante: row.pe_dominante,
      alturaCm: row.altura_cm,
      pesoKg: row.peso_kg,
      tempoExperienciaAnos: row.tempo_experiencia_anos,
      objetivoEsportivo: row.objetivo_esportivo,
      qualificacoes: row.qualificacoes,
      disponivelParaTestes: Boolean(row.disponivel_para_testes),
      situacaoBusca: row.situacao_busca,
      videos: videos.map(v => ({ id: v.id, titulo: v.titulo, url: v.url, plataforma: v.plataforma, tipo: v.tipo })),
      metricas: metricas.map(m => ({ id: m.id, nomeMetrica: m.nome_metrica, valor: m.valor, unidade: m.unidade })),
      valencias: valencias.map(v => ({ id: v.id, tipo: v.tipo, nome: v.nome, nivel: v.nivel })),
      historico: historico.map(h => ({ id: h.id, organizacao: h.organizacao, categoria: h.categoria, posicao: h.posicao, inicioEm: h.inicio_em, fimEm: h.fim_em, descricao: h.descricao })),
      atualizadoEm: row.atualizado_em
    };
  } catch (error) {
    throw mapDbError(error);
  }
}
