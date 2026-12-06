import { createHttpError } from '../utils/httpError.js';
import { findUserById } from '../repositories/userRepository.js';
import { isBlockedBetween } from '../repositories/blockRepository.js';
import { assertUserCanActAsRecruiterOrPublisher } from './verificationService.js';
import {
  createMatchInterest,
  findMatchById,
  findMatchByPair,
  listReceivedInterests,
  listSentInterests,
  resetMatchInterest,
  updateMatchStatus,
} from '../repositories/matchRepository.js';

const RECRUITER_TYPES = new Set(['treinador', 'olheiro', 'clube']);

function parsePositiveId(value, label = 'ID inválido.') {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw createHttpError(400, label);
  return id;
}

function normalizeUserId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw createHttpError(401, 'Usuário não autenticado.');
  }
  return id;
}

function mapDbError(error) {
  if (error && (error.code === 'ECONNREFUSED' || error.code === 'ER_ACCESS_DENIED_ERROR' || error.code === 'ENOTFOUND')) {
    return createHttpError(503, 'Banco de dados indisponível. Verifique a configuração do MySQL.', { code: error.code });
  }
  if (error && error.code === 'ER_NO_SUCH_TABLE') {
    return createHttpError(503, 'Tabela de matches não encontrada. Aplique a migration 007_matches_interesses.sql.', { code: error.code });
  }
  if (error && error.code === 'ER_DUP_ENTRY') {
    return createHttpError(409, 'Já existe um interesse entre este recrutador e este atleta.');
  }
  return error;
}

function normalizeMessage(value) {
  if (value == null || String(value).trim() === '') return null;
  const msg = String(value).trim();
  if (msg.length > 300) {
    throw createHttpError(400, 'Dados inválidos.', [{ field: 'mensagem', message: 'Mensagem deve ter no máximo 300 caracteres.' }]);
  }
  return msg;
}

function toMatchDto(row) {
  const local = [row.atleta_cidade, row.atleta_estado].filter(Boolean).join('/') || null;
  return {
    id: row.id,
    status: row.status,
    mensagem: row.mensagem,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
    respondidoEm: row.respondido_em,
    recrutador: {
      id: row.recrutador_usuario_id,
      nome: row.recrutador_nome,
      username: row.recrutador_username,
      tipoPerfil: row.recrutador_tipo,
    },
    atleta: {
      usuarioId: row.atleta_usuario_id,
      nome: row.atleta_nome,
      username: row.atleta_username,
      perfilId: row.atleta_perfil_id || null,
      modalidade: row.atleta_modalidade || null,
      posicaoPrincipal: row.atleta_posicao || null,
      local,
    },
  };
}

async function getViewerOrThrow(viewerId) {
  const id = normalizeUserId(viewerId);
  const viewer = await findUserById(id);
  if (!viewer || !viewer.ativo) throw createHttpError(401, 'Usuário não autenticado.');
  return viewer;
}

async function ensureRecruiter(viewerId) {
  const viewer = await getViewerOrThrow(viewerId);
  if (!RECRUITER_TYPES.has(viewer.tipo_perfil)) {
    throw createHttpError(403, 'Apenas treinadores, olheiros ou clubes podem enviar interesse.');
  }
  return viewer;
}

async function ensureAthlete(viewerId) {
  const viewer = await getViewerOrThrow(viewerId);
  if (viewer.tipo_perfil !== 'atleta') {
    throw createHttpError(403, 'Apenas atletas podem responder interesses.');
  }
  return viewer;
}

export async function createInterest({ recruiterUserId, athleteUserId, mensagem }) {
  try {
    const recruiter = await ensureRecruiter(recruiterUserId);
    // Verificação obrigatória para atuar procurando/contratando (treinador/olheiro/clube)
    await assertUserCanActAsRecruiterOrPublisher(recruiter.id);
    const recruiterId = Number(recruiter.id);
    const athleteId = parsePositiveId(athleteUserId, 'ID de atleta inválido.');
    if (recruiterId === athleteId) {
      throw createHttpError(400, 'Você não pode enviar interesse para si mesmo.');
    }

    const athleteUser = await findUserById(athleteId);
    if (!athleteUser || !athleteUser.ativo || athleteUser.tipo_perfil !== 'atleta') {
      throw createHttpError(404, 'Atleta não encontrado.');
    }

    const blocked = await isBlockedBetween(recruiterId, athleteId);
    if (blocked) {
      throw createHttpError(403, 'Não é possível enviar interesse para este usuário.');
    }

    const cleanMessage = normalizeMessage(mensagem);
    const existing = await findMatchByPair(recruiterId, athleteId);

    if (existing) {
      if (existing.status === 'pendente') {
        throw createHttpError(409, 'Já existe um interesse pendente para este atleta.');
      }
      if (existing.status === 'aceito') {
        return { created: false, match: toMatchDto(existing), message: 'Vocês já possuem um match.' };
      }
      // recusado -> permite reenviar (vira pendente)
      const reopened = await resetMatchInterest({ id: existing.id, mensagem: cleanMessage });
      return { created: true, reopened: true, match: toMatchDto(reopened) };
    }

    const created = await createMatchInterest({
      recrutadorUsuarioId: recruiterId,
      atletaUsuarioId: athleteId,
      mensagem: cleanMessage,
    });
    return { created: true, reopened: false, match: toMatchDto(created) };
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function listMyMatches(userId) {
  try {
    const viewer = await getViewerOrThrow(userId);

    if (viewer.tipo_perfil === 'atleta') {
      const rows = await listReceivedInterests(userId);
      const items = rows.map(toMatchDto);
      return {
        role: 'atleta',
        items,
        summary: {
          total: items.length,
          pendentes: items.filter((i) => i.status === 'pendente').length,
          aceitos: items.filter((i) => i.status === 'aceito').length,
          recusados: items.filter((i) => i.status === 'recusado').length,
        },
      };
    }

    if (RECRUITER_TYPES.has(viewer.tipo_perfil)) {
      const rows = await listSentInterests(userId);
      const items = rows.map(toMatchDto);
      return {
        role: 'recrutador',
        items,
        summary: {
          total: items.length,
          pendentes: items.filter((i) => i.status === 'pendente').length,
          aceitos: items.filter((i) => i.status === 'aceito').length,
          recusados: items.filter((i) => i.status === 'recusado').length,
        },
      };
    }

    // admirador (ou outros) - sem funcionalidade de match no MVP
    return {
      role: viewer.tipo_perfil,
      items: [],
      summary: { total: 0, pendentes: 0, aceitos: 0, recusados: 0 },
      message: 'Matches disponíveis apenas para atletas e recrutadores no momento.',
    };
  } catch (error) {
    throw mapDbError(error);
  }
}

async function respondInterest({ athleteUserId, matchId, status }) {
  try {
    await ensureAthlete(athleteUserId);
    const id = parsePositiveId(matchId, 'ID do match inválido.');
    const match = await findMatchById(id);
    if (!match || Number(match.atleta_usuario_id) !== Number(athleteUserId)) {
      throw createHttpError(404, 'Interesse não encontrado.');
    }

    const blocked = await isBlockedBetween(match.recrutador_usuario_id, match.atleta_usuario_id);
    if (blocked) {
      throw createHttpError(403, 'Não é possível responder este interesse porque existe bloqueio entre os usuários.');
    }

    if (match.status !== 'pendente') {
      throw createHttpError(409, 'Este interesse já foi respondido.');
    }

    const updated = await updateMatchStatus({ id, status });
    return { match: toMatchDto(updated) };
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function acceptInterest({ athleteUserId, matchId }) {
  return respondInterest({ athleteUserId, matchId, status: 'aceito' });
}

export async function rejectInterest({ athleteUserId, matchId }) {
  return respondInterest({ athleteUserId, matchId, status: 'recusado' });
}

export async function getMatchStatusForAthleteUser({ viewer, athleteUserId }) {
  try {
    if (!viewer || !RECRUITER_TYPES.has(viewer.tipoPerfil)) {
      return { canSend: false, reason: 'only_recruiters' };
    }
    const athleteId = parsePositiveId(athleteUserId, 'ID de atleta inválido.');
    const existing = await findMatchByPair(viewer.sub, athleteId);
    if (!existing) return { canSend: true, status: null };
    return { canSend: existing.status === 'recusado', status: existing.status, matchId: existing.id };
  } catch (error) {
    if (error && error.code === 'ER_NO_SUCH_TABLE') {
      return { canSend: false, reason: 'migration_missing' };
    }
    throw mapDbError(error);
  }
}
