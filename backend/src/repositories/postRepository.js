import { query } from '../config/database.js';

function buildBaseSelectColumns(viewerId) {
  return `
    SELECT
      p.id,
      p.autor_usuario_id,
      u.nome AS autor_nome,
      u.username AS autor_username,
      u.tipo_perfil AS autor_tipo_perfil,
      p.modalidade_id,
      m.nome AS modalidade_nome,
      p.topico,
      p.conteudo,
      p.visibilidade,
      p.criado_em,
      p.atualizado_em,
      (SELECT COUNT(*) FROM post_curtidas pc WHERE pc.post_id = p.id) AS curtidas_count,
      (SELECT COUNT(*) FROM post_comentarios pcmt WHERE pcmt.post_id = p.id) AS comentarios_count,
      ${viewerId ? `EXISTS(SELECT 1 FROM post_curtidas pc2 WHERE pc2.post_id = p.id AND pc2.usuario_id = ?) AS curtido_por_mim` : '0 AS curtido_por_mim'}
  `;
}

function buildBaseFrom() {
  return `
    FROM posts p
    INNER JOIN usuarios u ON u.id = p.autor_usuario_id
    LEFT JOIN modalidades m ON m.id = p.modalidade_id
  `;
}

export async function createPost({ autorUsuarioId, modalidadeId, topico, conteudo }) {
  const result = await query(
    `INSERT INTO posts (autor_usuario_id, modalidade_id, topico, conteudo, visibilidade)
     VALUES (?, ?, ?, ?, 'publico')`,
    [autorUsuarioId, modalidadeId, topico, conteudo]
  );
  return findPostById(result.insertId, autorUsuarioId);
}

export async function findPostById(postId, viewerId = null) {
  const params = [];
  const selectCols = buildBaseSelectColumns(viewerId);
  if (viewerId) params.push(viewerId);
  params.push(postId);
  const rows = await query(`${selectCols} ${buildBaseFrom()} WHERE p.id = ? LIMIT 1`, params);
  return rows[0] || null;
}

export async function listFeedPosts({ viewerId = null, limit = 20, offset = 0, preferencia = null }) {
  const params = [];
  const where = ['u.ativo = 1'];

  // Bloqueio em qualquer direção (quando autenticado)
  if (viewerId) {
    where.push(`NOT EXISTS (
      SELECT 1 FROM usuario_bloqueios ub
      WHERE (ub.bloqueador_id = ? AND ub.bloqueado_id = p.autor_usuario_id)
         OR (ub.bloqueador_id = p.autor_usuario_id AND ub.bloqueado_id = ?)
    )`);
    params.push(viewerId, viewerId);
  }

  // Ocultar por palavras-chave (quando autenticado)
  if (viewerId) {
    where.push(`NOT EXISTS (
      SELECT 1
      FROM usuario_palavras_chave upc
      WHERE upc.usuario_id = ?
        AND upc.tipo = 'ocultar'
        AND LOWER(p.conteudo) LIKE CONCAT('%', LOWER(upc.palavra), '%')
    )`);
    params.push(viewerId);
  }

  const whereSql = `WHERE ${where.join(' AND ')}`;

  // Score simples de relevância por preferências do usuário
  let scoreSql = '0';
  const scoreParams = [];
  if (viewerId && preferencia) {
    const topicos = Array.isArray(preferencia.topicos) ? preferencia.topicos : [];
    const modalidades = Array.isArray(preferencia.modalidadesPreferidas)
      ? preferencia.modalidadesPreferidas.map((m) => m.id).filter(Boolean)
      : [];
    const interesses = Array.isArray(preferencia.palavrasInteresse) ? preferencia.palavrasInteresse : [];

    const parts = ['0'];
    if (topicos.length > 0) {
      const placeholders = topicos.map(() => '?').join(', ');
      parts.push(`CASE WHEN p.topico IN (${placeholders}) THEN 3 ELSE 0 END`);
      scoreParams.push(...topicos);
    }
    if (modalidades.length > 0) {
      const placeholders = modalidades.map(() => '?').join(', ');
      parts.push(`CASE WHEN p.modalidade_id IN (${placeholders}) THEN 3 ELSE 0 END`);
      scoreParams.push(...modalidades);
    }
    if (interesses.length > 0) {
      interesses.forEach((palavra) => {
        parts.push(`CASE WHEN LOWER(p.conteudo) LIKE ? THEN 1 ELSE 0 END`);
        scoreParams.push(`%${String(palavra).toLowerCase()}%`);
      });
    }
    scoreSql = parts.join(' + ');
  }

  const selectCols = buildBaseSelectColumns(viewerId);
  const baseParams = [];
  if (viewerId) baseParams.push(viewerId); // curtido_por_mim exists
  baseParams.push(...scoreParams);
  baseParams.push(...params);
  baseParams.push(limit, offset);

  const sql = `
    ${selectCols},
    (${scoreSql}) AS relevancia
    ${buildBaseFrom()}
    ${whereSql}
    ORDER BY relevancia DESC, p.criado_em DESC, p.id DESC
    LIMIT ? OFFSET ?
  `;

  return query(sql, baseParams);
}

export async function addLike({ postId, userId }) {
  await query(
    `INSERT IGNORE INTO post_curtidas (post_id, usuario_id) VALUES (?, ?)`,
    [postId, userId]
  );
}

export async function removeLike({ postId, userId }) {
  await query(`DELETE FROM post_curtidas WHERE post_id = ? AND usuario_id = ?`, [postId, userId]);
}
