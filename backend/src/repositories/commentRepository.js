import { query } from '../config/database.js';

export async function listCommentsByPost({ postId, viewerId = null, limit = 50 }) {
  const params = [];
  let blockFilter = '';
  if (viewerId) {
    // oculta comentários de usuários bloqueados em qualquer direção com o viewer
    blockFilter = `
      AND NOT EXISTS (
        SELECT 1 FROM usuario_bloqueios ub
        WHERE (ub.bloqueador_id = ? AND ub.bloqueado_id = c.autor_usuario_id)
           OR (ub.bloqueador_id = c.autor_usuario_id AND ub.bloqueado_id = ?)
      )
    `;
    params.push(viewerId, viewerId);
  }

  params.push(postId, limit);

  return query(
    `SELECT
      c.id,
      c.post_id,
      c.autor_usuario_id,
      u.nome AS autor_nome,
      u.username AS autor_username,
      u.tipo_perfil AS autor_tipo_perfil,
      c.conteudo,
      c.criado_em
     FROM post_comentarios c
     INNER JOIN usuarios u ON u.id = c.autor_usuario_id
     WHERE 1=1
     ${blockFilter}
       AND c.post_id = ?
       AND u.ativo = 1
     ORDER BY c.criado_em ASC, c.id ASC
     LIMIT ?`,
    params
  );
}

export async function createComment({ postId, autorUsuarioId, conteudo }) {
  const result = await query(
    `INSERT INTO post_comentarios (post_id, autor_usuario_id, conteudo)
     VALUES (?, ?, ?)`,
    [postId, autorUsuarioId, conteudo]
  );

  const rows = await query(
    `SELECT
      c.id,
      c.post_id,
      c.autor_usuario_id,
      u.nome AS autor_nome,
      u.username AS autor_username,
      u.tipo_perfil AS autor_tipo_perfil,
      c.conteudo,
      c.criado_em
     FROM post_comentarios c
     INNER JOIN usuarios u ON u.id = c.autor_usuario_id
     WHERE c.id = ?
     LIMIT 1`,
    [result.insertId]
  );
  return rows[0] || null;
}
