import { createHttpError } from '../utils/httpError.js';
import { findUserById } from '../repositories/userRepository.js';
import { countUnreadNotifications, createNotification, listNotificationsByUser, markAllNotificationsRead, markNotificationRead } from '../repositories/notificationRepository.js';

function mapDbError(error) {
  if (error && (error.code === 'ECONNREFUSED' || error.code === 'ER_ACCESS_DENIED_ERROR' || error.code === 'ENOTFOUND')) {
    return createHttpError(503, 'Banco de dados indisponível. Verifique a configuração do MySQL.', { code: error.code });
  }
  if (error && error.code === 'ER_NO_SUCH_TABLE') {
    return createHttpError(503, 'Tabela de notificações não encontrada. Aplique a migration 013_notificacoes.sql.', { code: error.code });
  }
  return error;
}

function normalize(row) {
  return {
    id: row.id,
    tipo: row.tipo,
    referenciaTipo: row.referencia_tipo,
    referenciaId: row.referencia_id,
    titulo: row.titulo,
    mensagem: row.mensagem,
    lida: Boolean(row.lida_em),
    lidaEm: row.lida_em,
    criadoEm: row.criado_em,
  };
}

export async function getUnreadCount(userId) {
  try {
    const user = await findUserById(userId);
    if (!user || !user.ativo) throw createHttpError(401, 'Usuário não autenticado.');
    const total = await countUnreadNotifications(userId);
    return { unreadCount: total };
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function getMyNotifications(userId) {
  try {
    const user = await findUserById(userId);
    if (!user || !user.ativo) throw createHttpError(401, 'Usuário não autenticado.');
    const [items, unreadCount] = await Promise.all([
      listNotificationsByUser(userId, { limit: 30 }),
      countUnreadNotifications(userId),
    ]);
    return { unreadCount, items: items.map(normalize) };
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function readOneNotification({ userId, notificationId }) {
  try {
    const id = Number(notificationId);
    if (!Number.isInteger(id) || id <= 0) throw createHttpError(400, 'ID de notificação inválido.');
    await markNotificationRead({ id, userId });
    return { ok: true };
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function readAllNotifications(userId) {
  try {
    await markAllNotificationsRead(userId);
    return { ok: true };
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function notifyUserSafe(payload) {
  try {
    await createNotification(payload);
  } catch (error) {
    // notificação não deve quebrar fluxo principal
    if (error && error.code === 'ER_NO_SUCH_TABLE') return;
    console.warn('[notifications] falha ao criar notificação:', error?.message || error);
  }
}
