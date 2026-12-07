import { query } from '../config/database.js';

function normalizePair(userA, userB) {
  const a = Number(userA);
  const b = Number(userB);
  return a < b ? [a, b] : [b, a];
}

export async function findConversationById(conversationId) {
  const rows = await query(
    `SELECT id, usuario_a_id, usuario_b_id, match_interesse_id, criado_em, atualizado_em, ultima_mensagem_em
     FROM conversas
     WHERE id = ?
     LIMIT 1`,
    [conversationId]
  );
  return rows[0] || null;
}

export async function findConversationByPair(userA, userB) {
  const [a, b] = normalizePair(userA, userB);
  const rows = await query(
    `SELECT id, usuario_a_id, usuario_b_id, match_interesse_id, criado_em, atualizado_em, ultima_mensagem_em
     FROM conversas
     WHERE usuario_a_id = ? AND usuario_b_id = ?
     LIMIT 1`,
    [a, b]
  );
  return rows[0] || null;
}

export async function createConversation({ userA, userB, matchInteresseId = null }) {
  const [a, b] = normalizePair(userA, userB);
  const result = await query(
    `INSERT INTO conversas (usuario_a_id, usuario_b_id, match_interesse_id)
     VALUES (?, ?, ?)`,
    [a, b, matchInteresseId]
  );
  return findConversationById(result.insertId);
}

export async function touchConversation(conversationId) {
  await query(
    `UPDATE conversas SET ultima_mensagem_em = CURRENT_TIMESTAMP, atualizado_em = CURRENT_TIMESTAMP WHERE id = ?`,
    [conversationId]
  );
}

export async function listConversationsForUser(userId) {
  return query(
    `SELECT
      c.id,
      c.usuario_a_id,
      c.usuario_b_id,
      c.match_interesse_id,
      c.criado_em,
      c.atualizado_em,
      c.ultima_mensagem_em,
      CASE WHEN c.usuario_a_id = ? THEN c.usuario_b_id ELSE c.usuario_a_id END AS outro_usuario_id,
      u.nome AS outro_nome,
      u.username AS outro_username,
      u.tipo_perfil AS outro_tipo_perfil,
      lm.id AS ultima_mensagem_id,
      lm.conteudo AS ultima_mensagem_conteudo,
      lm.criado_em AS ultima_mensagem_criado_em,
      lm.remetente_usuario_id AS ultima_mensagem_remetente_id,
      (
        SELECT COUNT(*)
        FROM mensagens m2
        WHERE m2.conversa_id = c.id
          AND m2.remetente_usuario_id <> ?
          AND m2.lida_em IS NULL
      ) AS nao_lidas
     FROM conversas c
     INNER JOIN usuarios u
       ON u.id = CASE WHEN c.usuario_a_id = ? THEN c.usuario_b_id ELSE c.usuario_a_id END
     LEFT JOIN mensagens lm ON lm.id = (
       SELECT m3.id
       FROM mensagens m3
       WHERE m3.conversa_id = c.id
       ORDER BY m3.criado_em DESC, m3.id DESC
       LIMIT 1
     )
     WHERE (c.usuario_a_id = ? OR c.usuario_b_id = ?)
       AND NOT EXISTS (
         SELECT 1 FROM usuario_bloqueios ub
         WHERE (ub.bloqueador_id = ? AND ub.bloqueado_id = (CASE WHEN c.usuario_a_id = ? THEN c.usuario_b_id ELSE c.usuario_a_id END))
            OR (ub.bloqueador_id = (CASE WHEN c.usuario_a_id = ? THEN c.usuario_b_id ELSE c.usuario_a_id END) AND ub.bloqueado_id = ?)
       )
     ORDER BY COALESCE(c.ultima_mensagem_em, c.atualizado_em, c.criado_em) DESC, c.id DESC`,
    [userId, userId, userId, userId, userId, userId, userId, userId, userId]
  );
}

export async function listMessages(conversationId, { limit = 50, beforeId = null } = {}) {
  const params = [conversationId];
  let beforeSql = '';
  if (beforeId) {
    beforeSql = 'AND id < ?';
    params.push(beforeId);
  }
  params.push(limit);

  const rows = await query(
    `SELECT id, conversa_id, remetente_usuario_id, conteudo, lida_em, criado_em
     FROM mensagens
     WHERE conversa_id = ?
     ${beforeSql}
     ORDER BY id DESC
     LIMIT ?`,
    params
  );
  return rows.reverse();
}

export async function createMessage({ conversationId, senderUserId, conteudo }) {
  const result = await query(
    `INSERT INTO mensagens (conversa_id, remetente_usuario_id, conteudo)
     VALUES (?, ?, ?)`,
    [conversationId, senderUserId, conteudo]
  );
  const rows = await query(
    `SELECT id, conversa_id, remetente_usuario_id, conteudo, lida_em, criado_em
     FROM mensagens WHERE id = ? LIMIT 1`,
    [result.insertId]
  );
  return rows[0] || null;
}

export async function markMessagesAsRead({ conversationId, readerUserId }) {
  await query(
    `UPDATE mensagens
     SET lida_em = CURRENT_TIMESTAMP
     WHERE conversa_id = ?
       AND remetente_usuario_id <> ?
       AND lida_em IS NULL`,
    [conversationId, readerUserId]
  );
}
