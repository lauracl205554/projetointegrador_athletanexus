import { query } from '../config/database.js';

export async function findBlock(blockerId, blockedId) {
  const rows = await query(
    `SELECT id, bloqueador_id, bloqueado_id, criado_em
     FROM usuario_bloqueios
     WHERE bloqueador_id = ? AND bloqueado_id = ?
     LIMIT 1`,
    [blockerId, blockedId]
  );
  return rows[0] || null;
}

export async function isBlockedBetween(userAId, userBId) {
  const rows = await query(
    `SELECT id
     FROM usuario_bloqueios
     WHERE (bloqueador_id = ? AND bloqueado_id = ?)
        OR (bloqueador_id = ? AND bloqueado_id = ?)
     LIMIT 1`,
    [userAId, userBId, userBId, userAId]
  );
  return Boolean(rows[0]);
}

export async function createBlock(blockerId, blockedId) {
  await query(
    `INSERT INTO usuario_bloqueios (bloqueador_id, bloqueado_id)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE criado_em = criado_em`,
    [blockerId, blockedId]
  );
  return findBlock(blockerId, blockedId);
}

export async function deleteBlock(blockerId, blockedId) {
  const result = await query(
    `DELETE FROM usuario_bloqueios
     WHERE bloqueador_id = ? AND bloqueado_id = ?`,
    [blockerId, blockedId]
  );
  return result.affectedRows > 0;
}

export async function listBlockedUsersByBlocker(blockerId) {
  return query(
    `SELECT
       b.id AS bloqueio_id,
       b.bloqueado_id AS usuario_id,
       u.nome,
       u.username,
       u.tipo_perfil,
       b.criado_em
     FROM usuario_bloqueios b
     INNER JOIN usuarios u ON u.id = b.bloqueado_id
     WHERE b.bloqueador_id = ?
     ORDER BY b.criado_em DESC`,
    [blockerId]
  );
}
