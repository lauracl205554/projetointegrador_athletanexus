import { query } from '../config/database.js';

const BASE_SELECT = `
  SELECT
    mi.id,
    mi.recrutador_usuario_id,
    mi.atleta_usuario_id,
    mi.status,
    mi.mensagem,
    mi.criado_em,
    mi.atualizado_em,
    mi.respondido_em,
    ur.nome AS recrutador_nome,
    ur.username AS recrutador_username,
    ur.tipo_perfil AS recrutador_tipo,
    ua.nome AS atleta_nome,
    ua.username AS atleta_username,
    pa.id AS atleta_perfil_id,
    pa.posicao_principal AS atleta_posicao,
    pa.cidade AS atleta_cidade,
    pa.estado AS atleta_estado,
    m.nome AS atleta_modalidade
  FROM matches_interesses mi
  INNER JOIN usuarios ur ON ur.id = mi.recrutador_usuario_id
  INNER JOIN usuarios ua ON ua.id = mi.atleta_usuario_id
  LEFT JOIN perfis_atleta pa ON pa.usuario_id = ua.id
  LEFT JOIN modalidades m ON m.id = pa.modalidade_id
`;

export async function findMatchById(id) {
  const rows = await query(`${BASE_SELECT} WHERE mi.id = ? LIMIT 1`, [id]);
  return rows[0] || null;
}

export async function findMatchByPair(recrutadorUsuarioId, atletaUsuarioId) {
  const rows = await query(
    `${BASE_SELECT} WHERE mi.recrutador_usuario_id = ? AND mi.atleta_usuario_id = ? LIMIT 1`,
    [recrutadorUsuarioId, atletaUsuarioId]
  );
  return rows[0] || null;
}

export async function createMatchInterest({ recrutadorUsuarioId, atletaUsuarioId, mensagem }) {
  const result = await query(
    `INSERT INTO matches_interesses (recrutador_usuario_id, atleta_usuario_id, status, mensagem)
     VALUES (?, ?, 'pendente', ?)`,
    [recrutadorUsuarioId, atletaUsuarioId, mensagem || null]
  );
  return findMatchById(result.insertId);
}

export async function updateMatchStatus({ id, status }) {
  await query(
    `UPDATE matches_interesses
     SET status = ?, respondido_em = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [status, id]
  );
  return findMatchById(id);
}

export async function resetMatchInterest({ id, mensagem }) {
  await query(
    `UPDATE matches_interesses
     SET status = 'pendente', mensagem = ?, respondido_em = NULL
     WHERE id = ?`,
    [mensagem || null, id]
  );
  return findMatchById(id);
}

export async function listReceivedInterests(atletaUsuarioId) {
  return query(
    `${BASE_SELECT}
     WHERE mi.atleta_usuario_id = ?
       AND NOT EXISTS (
         SELECT 1 FROM usuario_bloqueios ub
         WHERE (ub.bloqueador_id = mi.atleta_usuario_id AND ub.bloqueado_id = mi.recrutador_usuario_id)
            OR (ub.bloqueador_id = mi.recrutador_usuario_id AND ub.bloqueado_id = mi.atleta_usuario_id)
       )
     ORDER BY
       CASE mi.status WHEN 'pendente' THEN 0 WHEN 'aceito' THEN 1 ELSE 2 END,
       mi.criado_em DESC`,
    [atletaUsuarioId]
  );
}

export async function listSentInterests(recrutadorUsuarioId) {
  return query(
    `${BASE_SELECT}
     WHERE mi.recrutador_usuario_id = ?
       AND NOT EXISTS (
         SELECT 1 FROM usuario_bloqueios ub
         WHERE (ub.bloqueador_id = mi.recrutador_usuario_id AND ub.bloqueado_id = mi.atleta_usuario_id)
            OR (ub.bloqueador_id = mi.atleta_usuario_id AND ub.bloqueado_id = mi.recrutador_usuario_id)
       )
     ORDER BY
       CASE mi.status WHEN 'aceito' THEN 0 WHEN 'pendente' THEN 1 ELSE 2 END,
       mi.criado_em DESC`,
    [recrutadorUsuarioId]
  );
}
