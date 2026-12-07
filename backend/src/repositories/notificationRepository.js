import { query } from '../config/database.js';

export async function createNotification({ usuarioId, tipo, referenciaTipo = null, referenciaId = null, titulo, mensagem }) {
  await query(
    `INSERT INTO notificacoes (usuario_id, tipo, referencia_tipo, referencia_id, titulo, mensagem)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [usuarioId, tipo, referenciaTipo, referenciaId, titulo, mensagem]
  );
}

export async function listNotificationsByUser(userId, { limit = 30 } = {}) {
  return query(
    `SELECT id, usuario_id, tipo, referencia_tipo, referencia_id, titulo, mensagem, lida_em, criado_em
     FROM notificacoes
     WHERE usuario_id = ?
     ORDER BY criado_em DESC, id DESC
     LIMIT ?`,
    [userId, limit]
  );
}

export async function countUnreadNotifications(userId) {
  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM notificacoes
     WHERE usuario_id = ? AND lida_em IS NULL`,
    [userId]
  );
  return Number(rows[0]?.total || 0);
}

export async function markNotificationRead({ id, userId }) {
  await query(
    `UPDATE notificacoes
     SET lida_em = CURRENT_TIMESTAMP
     WHERE id = ? AND usuario_id = ? AND lida_em IS NULL`,
    [id, userId]
  );
}

export async function markAllNotificationsRead(userId) {
  await query(
    `UPDATE notificacoes
     SET lida_em = CURRENT_TIMESTAMP
     WHERE usuario_id = ? AND lida_em IS NULL`,
    [userId]
  );
}

export async function markConversationNotificationsRead({ userId, conversationId }) {
  await query(
    `UPDATE notificacoes
     SET lida_em = CURRENT_TIMESTAMP
     WHERE usuario_id = ?
       AND lida_em IS NULL
       AND tipo = 'nova_mensagem'
       AND referencia_tipo = 'conversa'
       AND referencia_id = ?`,
    [userId, conversationId]
  );
}
