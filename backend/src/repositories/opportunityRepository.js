import { query } from '../config/database.js';

const BASE_SELECT = `
  SELECT
    o.id,
    o.clube_usuario_id AS autor_usuario_id,
    u.nome AS autor_nome,
    u.username AS autor_username,
    u.tipo_perfil AS autor_tipo_perfil,
    o.modalidade_id,
    m.nome AS modalidade_nome,
    o.titulo,
    o.descricao,
    o.requisitos,
    o.tipo,
    o.publico_alvo,
    o.cidade,
    o.estado,
    o.data_inicio,
    o.data_fim,
    o.link_contato,
    o.status,
    o.criado_em,
    o.atualizado_em
  FROM oportunidades o
  INNER JOIN usuarios u ON u.id = o.clube_usuario_id
  LEFT JOIN modalidades m ON m.id = o.modalidade_id
`;

export async function createOpportunity(data) {
  const result = await query(
    `INSERT INTO oportunidades (
      clube_usuario_id, modalidade_id, titulo, descricao, requisitos, tipo, publico_alvo,
      cidade, estado, data_inicio, data_fim, link_contato, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.autorUsuarioId,
      data.modalidadeId,
      data.titulo,
      data.descricao,
      data.requisitos,
      data.tipo,
      data.publicoAlvo,
      data.cidade,
      data.estado,
      data.dataInicio,
      data.dataFim,
      data.linkContato,
      data.status,
    ]
  );
  return findOpportunityById(result.insertId);
}

export async function findOpportunityById(id) {
  const rows = await query(`${BASE_SELECT} WHERE o.id = ? LIMIT 1`, [id]);
  return rows[0] || null;
}

export async function listOpportunities(filters) {
  const where = ['1=1'];
  const params = [];

  if (filters.status) {
    where.push('o.status = ?');
    params.push(filters.status);
  }
  if (filters.modalidadeId) {
    where.push('o.modalidade_id = ?');
    params.push(filters.modalidadeId);
  }
  if (filters.estado) {
    where.push('o.estado = ?');
    params.push(filters.estado);
  }
  if (filters.cidade) {
    where.push('o.cidade LIKE ?');
    params.push(`%${filters.cidade}%`);
  }
  if (filters.tipo) {
    where.push('o.tipo = ?');
    params.push(filters.tipo);
  }
  if (filters.q) {
    where.push('(o.titulo LIKE ? OR o.descricao LIKE ? OR o.requisitos LIKE ? OR o.publico_alvo LIKE ? OR u.nome LIKE ?)');
    params.push(`%${filters.q}%`, `%${filters.q}%`, `%${filters.q}%`, `%${filters.q}%`, `%${filters.q}%`);
  }

  const whereSql = `WHERE ${where.join(' AND ')}`;
  const countRows = await query(
    `SELECT COUNT(*) AS total
     FROM oportunidades o
     INNER JOIN usuarios u ON u.id = o.clube_usuario_id
     ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const rows = await query(
    `${BASE_SELECT}
     ${whereSql}
     ORDER BY (o.status = 'aberta') DESC, o.data_inicio DESC, o.criado_em DESC
     LIMIT ? OFFSET ?`,
    [...params, filters.limit, filters.offset]
  );

  return { items: rows, total };
}

export async function listOpportunitiesByAuthor(authorId) {
  return query(
    `${BASE_SELECT}
     WHERE o.clube_usuario_id = ?
     ORDER BY o.criado_em DESC`,
    [authorId]
  );
}

export async function updateOpportunityStatus({ id, autorUsuarioId, status }) {
  const result = await query(
    `UPDATE oportunidades SET status = ? WHERE id = ? AND clube_usuario_id = ?`,
    [status, id, autorUsuarioId]
  );
  return result.affectedRows > 0;
}
