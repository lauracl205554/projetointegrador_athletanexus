import { createHttpError } from '../utils/httpError.js';
import { findUserById } from '../repositories/userRepository.js';
import { isBlockedBetween } from '../repositories/blockRepository.js';
import { findMatchById, findMatchByPair } from '../repositories/matchRepository.js';
import {
  createConversation,
  createMessage,
  findConversationById,
  findConversationByPair,
  listConversationsForUser,
  listMessages,
  markMessagesAsRead,
  touchConversation,
} from '../repositories/chatRepository.js';
import { notifyUserSafe } from './notificationService.js';
import { markConversationNotificationsRead } from '../repositories/notificationRepository.js';

function mapDbError(error) {
  if (error && (error.code === 'ECONNREFUSED' || error.code === 'ER_ACCESS_DENIED_ERROR' || error.code === 'ENOTFOUND')) {
    return createHttpError(503, 'Banco de dados indisponível. Verifique a configuração do MySQL.', { code: error.code });
  }
  if (error && error.code === 'ER_NO_SUCH_TABLE') {
    return createHttpError(503, 'Tabela de chat não encontrada. Aplique a migration 011_chat_mensagens.sql.', { code: error.code });
  }
  return error;
}

function parsePositiveId(value, message) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw createHttpError(400, message);
  return id;
}

function getOtherUserId(conversation, userId) {
  const me = Number(userId);
  if (Number(conversation.usuario_a_id) === me) return Number(conversation.usuario_b_id);
  if (Number(conversation.usuario_b_id) === me) return Number(conversation.usuario_a_id);
  return null;
}

async function ensureParticipant(conversationId, userId) {
  const conv = await findConversationById(conversationId);
  if (!conv) throw createHttpError(404, 'Conversa não encontrada.');
  const otherUserId = getOtherUserId(conv, userId);
  if (!otherUserId) throw createHttpError(403, 'Você não participa desta conversa.');
  return { conv, otherUserId };
}

async function ensureNoBlock(userA, userB) {
  let blocked = false;
  try {
    blocked = await isBlockedBetween(userA, userB);
  } catch (error) {
    // Se migration de bloqueio não existir, não bloqueia por engano.
    if (!(error && error.code === 'ER_NO_SUCH_TABLE')) throw error;
  }
  if (blocked) throw createHttpError(403, 'Não é possível usar o chat com este usuário devido a bloqueio.');
}

async function getMatchBetweenUsers(userId, otherUserId) {
  let match = await findMatchByPair(userId, otherUserId);
  if (!match) match = await findMatchByPair(otherUserId, userId);
  return match || null;
}

function normalizeConversationRow(row, currentUserId) {
  const lastMsg = row.ultima_mensagem_id ? {
    id: row.ultima_mensagem_id,
    conteudo: row.ultima_mensagem_conteudo,
    criadoEm: row.ultima_mensagem_criado_em,
    remetenteUsuarioId: row.ultima_mensagem_remetente_id,
    enviadaPorMim: Number(row.ultima_mensagem_remetente_id) === Number(currentUserId),
  } : null;

  return {
    id: row.id,
    matchInteresseId: row.match_interesse_id,
    outroUsuario: {
      id: row.outro_usuario_id,
      nome: row.outro_nome,
      username: row.outro_username,
      tipoPerfil: row.outro_tipo_perfil,
    },
    ultimaMensagem: lastMsg,
    naoLidas: Number(row.nao_lidas || 0),
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
    ultimaMensagemEm: row.ultima_mensagem_em,
  };
}

function normalizeMessageRow(row, currentUserId) {
  return {
    id: row.id,
    conversaId: row.conversa_id,
    remetenteUsuarioId: row.remetente_usuario_id,
    enviadaPorMim: Number(row.remetente_usuario_id) === Number(currentUserId),
    conteudo: row.conteudo,
    lidaEm: row.lida_em,
    criadoEm: row.criado_em,
  };
}

export async function listMyConversations(userId) {
  try {
    const rows = await listConversationsForUser(userId);
    return { items: rows.map((r) => normalizeConversationRow(r, userId)) };
  } catch (error) {
    throw mapDbError(error);
  }
}

async function openOrCreateConversation({ userId, otherUserId, matchInteresseId = null }) {
  const me = Number(userId);
  const other = Number(otherUserId);
  if (me === other) throw createHttpError(400, 'Você não pode abrir conversa consigo mesmo.');

  const [meUser, otherUser] = await Promise.all([findUserById(me), findUserById(other)]);
  if (!meUser || !meUser.ativo) throw createHttpError(401, 'Usuário não autenticado.');
  if (!otherUser || !otherUser.ativo) throw createHttpError(404, 'Usuário da conversa não encontrado.');

  await ensureNoBlock(me, other);

  let conversation = await findConversationByPair(me, other);
  if (!conversation) {
    try {
      conversation = await createConversation({ userA: me, userB: other, matchInteresseId });
    } catch (err) {
      // corrida: se outro request criou no meio, busca novamente
      if (err && err.code === 'ER_DUP_ENTRY') {
        conversation = await findConversationByPair(me, other);
      } else {
        throw err;
      }
    }
  }

  return { conversationId: conversation.id };
}

export async function openConversation({ userId, matchId = null, otherUserId = null }) {
  try {
    // Modo 1: abrir por match (compatibilidade; não exige mais match aceito)
    if (matchId !== null && matchId !== undefined && matchId !== '') {
      const id = parsePositiveId(matchId, 'ID de match inválido.');
      const match = await findMatchById(id);
      if (!match) throw createHttpError(404, 'Match não encontrado.');

      const me = Number(userId);
      const recruiterId = Number(match.recrutador_usuario_id);
      const athleteId = Number(match.atleta_usuario_id);
      if (me !== recruiterId && me !== athleteId) {
        throw createHttpError(403, 'Você não participa deste match.');
      }

      const targetId = me === recruiterId ? athleteId : recruiterId;
      return await openOrCreateConversation({ userId: me, otherUserId: targetId, matchInteresseId: match.id });
    }

    // Modo 2: abrir por usuário (chat liberado para todos)
    const targetId = parsePositiveId(otherUserId, 'ID de usuário inválido.');
    const match = await getMatchBetweenUsers(userId, targetId);
    return await openOrCreateConversation({
      userId,
      otherUserId: targetId,
      matchInteresseId: match?.id || null,
    });
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function getConversationMessages({ userId, conversationId, beforeId, limit }) {
  try {
    const convId = parsePositiveId(conversationId, 'ID de conversa inválido.');
    const { conv, otherUserId } = await ensureParticipant(convId, userId);
    await ensureNoBlock(userId, otherUserId);

    const safeLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 50));
    const safeBeforeId = beforeId ? parsePositiveId(beforeId, 'Cursor inválido.') : null;

    await markMessagesAsRead({ conversationId: conv.id, readerUserId: userId });
    try { await markConversationNotificationsRead({ userId, conversationId: conv.id }); } catch (_) { /* sem migration 013 ainda */ }
    const rows = await listMessages(conv.id, { limit: safeLimit, beforeId: safeBeforeId });

    const otherUser = await findUserById(otherUserId);
    return {
      conversation: {
        id: conv.id,
        matchInteresseId: conv.match_interesse_id,
        outroUsuario: otherUser ? {
          id: otherUser.id,
          nome: otherUser.nome,
          username: otherUser.username,
          tipoPerfil: otherUser.tipo_perfil,
        } : { id: otherUserId, nome: 'Usuário', username: '', tipoPerfil: '' },
      },
      items: rows.map((r) => normalizeMessageRow(r, userId)),
      paging: {
        limit: safeLimit,
        nextBeforeId: rows.length > 0 ? rows[0].id : null,
      },
    };
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function sendConversationMessage({ userId, conversationId, conteudo }) {
  try {
    const convId = parsePositiveId(conversationId, 'ID de conversa inválido.');
    const { conv, otherUserId } = await ensureParticipant(convId, userId);
    await ensureNoBlock(userId, otherUserId);

    const text = String(conteudo || '').trim();
    if (text.length < 1 || text.length > 2000) {
      throw createHttpError(400, 'Mensagem inválida.', [{ field: 'conteudo', message: 'A mensagem deve ter entre 1 e 2000 caracteres.' }]);
    }

    const row = await createMessage({ conversationId: conv.id, senderUserId: userId, conteudo: text });
    await touchConversation(conv.id);

    const sender = await findUserById(userId);
    const preview = text.length > 80 ? `${text.slice(0, 77)}...` : text;
    await notifyUserSafe({
      usuarioId: otherUserId,
      tipo: 'nova_mensagem',
      referenciaTipo: 'conversa',
      referenciaId: conv.id,
      titulo: 'Nova mensagem',
      mensagem: `${sender?.nome || 'Alguém'} enviou: ${preview}`,
    });

    return { message: normalizeMessageRow(row, userId) };
  } catch (error) {
    throw mapDbError(error);
  }
}
