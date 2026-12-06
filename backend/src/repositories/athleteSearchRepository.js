import { pool, query } from '../config/database.js';

function buildInClause(values) {
  const placeholders = values.map(() => '?').join(', ');
  return placeholders;
}

export async function searchAthletes(filters, viewerId = null) {
  const where = ['u.ativo = 1', "u.tipo_perfil = 'atleta'"];
  const params = [];

  // Oculta perfis com bloqueio em qualquer direção para usuários autenticados.
  if (viewerId) {
    where.push(`NOT EXISTS (
      SELECT 1 FROM usuario_bloqueios ub
      WHERE (ub.bloqueador_id = ? AND ub.bloqueado_id = u.id)
         OR (ub.bloqueador_id = u.id AND ub.bloqueado_id = ?)
    )`);
    params.push(viewerId, viewerId);
  }

  if (filters.modalidadeId) {
    where.push('pa.modalidade_id = ?');
    params.push(filters.modalidadeId);
  }
  if (filters.estado) {
    where.push('pa.estado = ?');
    params.push(filters.estado);
  }
  if (filters.cidade) {
    where.push('pa.cidade LIKE ?');
    params.push(`%${filters.cidade}%`);
  }
  if (filters.posicao) {
    where.push('pa.posicao_principal LIKE ?');
    params.push(`%${filters.posicao}%`);
  }
  if (filters.q) {
    where.push('(u.nome LIKE ? OR pa.objetivo_esportivo LIKE ? OR pa.bio LIKE ? OR pa.qualificacoes LIKE ?)');
    params.push(`%${filters.q}%`, `%${filters.q}%`, `%${filters.q}%`, `%${filters.q}%`);
  }
  if (filters.valenciaTipo) {
    where.push('EXISTS (SELECT 1 FROM atleta_valencias avf WHERE avf.perfil_atleta_id = pa.id AND avf.tipo = ?' + (filters.valenciaNome ? ' AND avf.nome LIKE ?' : '') + ')');
    params.push(filters.valenciaTipo);
    if (filters.valenciaNome) params.push(`%${filters.valenciaNome}%`);
  } else if (filters.valenciaNome) {
    where.push('EXISTS (SELECT 1 FROM atleta_valencias avn WHERE avn.perfil_atleta_id = pa.id AND avn.nome LIKE ?)');
    params.push(`%${filters.valenciaNome}%`);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const countSql = `
    SELECT COUNT(*) AS total
    FROM perfis_atleta pa
    INNER JOIN usuarios u ON u.id = pa.usuario_id
    LEFT JOIN modalidades m ON m.id = pa.modalidade_id
    ${whereSql}
  `;
  const [countRow] = await query(countSql, params);
  const total = Number(countRow?.total || 0);

  const sql = `
    SELECT
      pa.id,
      pa.usuario_id,
      u.nome,
      pa.modalidade_id,
      m.nome AS modalidade_nome,
      pa.data_nascimento,
      pa.idade,
      pa.cidade,
      pa.estado,
      pa.posicao_principal,
      pa.altura_cm,
      pa.peso_kg,
      pa.tempo_experiencia_anos,
      pa.objetivo_esportivo,
      pa.disponivel_para_testes,
      pa.situacao_busca,
      pa.atualizado_em
    FROM perfis_atleta pa
    INNER JOIN usuarios u ON u.id = pa.usuario_id
    LEFT JOIN modalidades m ON m.id = pa.modalidade_id
    ${whereSql}
    ORDER BY pa.atualizado_em DESC, pa.id DESC
    LIMIT ? OFFSET ?
  `;
  const rows = await query(sql, [...params, filters.limit, filters.offset]);

  const profileIds = rows.map((r) => r.id);
  let valenciasByProfile = new Map();
  if (profileIds.length > 0) {
    const placeholders = buildInClause(profileIds);
    const valRows = await query(
      `SELECT perfil_atleta_id, tipo, nome, nivel
       FROM atleta_valencias
       WHERE perfil_atleta_id IN (${placeholders})
       ORDER BY FIELD(tipo,'tecnica','tatica','fisica','mental','comportamental'), nome ASC`,
      profileIds
    );
    valenciasByProfile = valRows.reduce((map, row) => {
      const list = map.get(row.perfil_atleta_id) || [];
      list.push({ tipo: row.tipo, nome: row.nome, nivel: row.nivel });
      map.set(row.perfil_atleta_id, list);
      return map;
    }, new Map());
  }

  const items = rows.map((row) => ({
    id: row.id,
    usuarioId: row.usuario_id,
    nome: row.nome,
    modalidade: row.modalidade_id ? { id: row.modalidade_id, nome: row.modalidade_nome } : null,
    dataNascimento: row.data_nascimento,
    idade: row.idade,
    cidade: row.cidade,
    estado: row.estado,
    posicaoPrincipal: row.posicao_principal,
    alturaCm: row.altura_cm,
    pesoKg: row.peso_kg,
    tempoExperienciaAnos: row.tempo_experiencia_anos,
    objetivoEsportivo: row.objetivo_esportivo,
    disponivelParaTestes: Boolean(row.disponivel_para_testes),
    situacaoBusca: row.situacao_busca,
    valencias: (valenciasByProfile.get(row.id) || []).slice(0, 8),
    atualizadoEm: row.atualizado_em
  }));

  return { items, total };
}

export async function findPublicAthleteProfileById(atletaId) {
  const rows = await query(
    `SELECT
      pa.id,
      pa.usuario_id,
      u.nome,
      pa.modalidade_id,
      m.nome AS modalidade_nome,
      m.slug AS modalidade_slug,
      pa.data_nascimento,
      pa.idade,
      pa.cidade,
      pa.estado,
      pa.bio,
      pa.posicao_principal,
      pa.pe_dominante,
      pa.altura_cm,
      pa.peso_kg,
      pa.tempo_experiencia_anos,
      pa.objetivo_esportivo,
      pa.qualificacoes,
      pa.disponivel_para_testes,
      pa.situacao_busca,
      pa.atualizado_em
     FROM perfis_atleta pa
     INNER JOIN usuarios u ON u.id = pa.usuario_id
     LEFT JOIN modalidades m ON m.id = pa.modalidade_id
     WHERE pa.id = ? AND u.ativo = 1 AND u.tipo_perfil = 'atleta'
     LIMIT 1`,
    [atletaId]
  );
  return rows[0] || null;
}