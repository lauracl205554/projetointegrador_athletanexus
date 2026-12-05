import { pool, query } from '../config/database.js';

function buildInClause(values) {
  const placeholders = values.map(() => '?').join(', ');
  return placeholders;
}

export async function searchAthletes(filters) {
  const where = ['u.ativo = 1', "u.tipo_perfil = 'atleta'"];
  const params = [];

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
    where.push('EXISTS (SELECT 1 FROM atleta_valencias avf WHERE avf.atleta_id = pa.id AND avf.tipo = ?)');
    params.push(filters.valenciaTipo);
  }
  if (filters.valenciaNome) {
    where.push('EXISTS (SELECT 1 FROM atleta_valencias avn WHERE avn.atleta_id = pa.id AND avn.nome LIKE ?)');
    params.push(`%${filters.valenciaNome}%`);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const limit = filters.limit;
  const offset = filters.offset;

  const countRows = await query(
    `SELECT COUNT(*) AS total
     FROM perfis_atleta pa
     INNER JOIN usuarios u ON u.id = pa.usuario_id
     LEFT JOIN modalidades m ON m.id = pa.modalidade_id
     ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const rows = await query(
    `SELECT
      pa.id, pa.usuario_id, u.nome, pa.cidade, pa.estado, pa.posicao_principal,
      pa.objetivo_esportivo, pa.disponivel_para_testes, pa.atualizado_em,
      pa.modalidade_id, m.nome AS modalidade_nome, m.slug AS modalidade_slug
     FROM perfis_atleta pa
     INNER JOIN usuarios u ON u.id = pa.usuario_id
     LEFT JOIN modalidades m ON m.id = pa.modalidade_id
     ${whereSql}
     ORDER BY pa.atualizado_em DESC, pa.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const ids = rows.map((r) => r.id);
  let valencias = [];
  if (ids.length > 0) {
    const [vRows] = await pool.execute(
      `SELECT atleta_id, tipo, nome, nivel
       FROM atleta_valencias
       WHERE atleta_id IN (${buildInClause(ids)})
       ORDER BY id DESC`,
      ids
    );
    valencias = vRows;
  }

  const valenciasByAthlete = new Map();
  for (const v of valencias) {
    const list = valenciasByAthlete.get(v.atleta_id) || [];
    if (list.length < 4) list.push({ tipo: v.tipo, nome: v.nome, nivel: v.nivel });
    valenciasByAthlete.set(v.atleta_id, list);
  }

  return {
    total,
    items: rows.map((r) => ({
      id: r.id,
      usuarioId: r.usuario_id,
      nome: r.nome,
      cidade: r.cidade,
      estado: r.estado,
      posicaoPrincipal: r.posicao_principal,
      objetivoEsportivo: r.objetivo_esportivo,
      disponivelParaTestes: Boolean(r.disponivel_para_testes),
      modalidade: r.modalidade_id ? { id: r.modalidade_id, nome: r.modalidade_nome, slug: r.modalidade_slug } : null,
      valencias: valenciasByAthlete.get(r.id) || [],
      atualizadoEm: r.atualizado_em
    }))
  };
}

export async function findPublicAthleteProfileById(atletaId) {
  const rows = await query(
    `SELECT
      pa.id, pa.usuario_id, u.nome, u.tipo_perfil,
      pa.modalidade_id, m.nome AS modalidade_nome, m.slug AS modalidade_slug,
      pa.data_nascimento, pa.idade, pa.cidade, pa.estado, pa.bio, pa.posicao_principal, pa.pe_dominante,
      pa.altura_cm, pa.peso_kg, pa.tempo_experiencia_anos, pa.objetivo_esportivo, pa.qualificacoes,
      pa.disponivel_para_testes, pa.situacao_busca,
      pa.criado_em, pa.atualizado_em
     FROM perfis_atleta pa
     INNER JOIN usuarios u ON u.id = pa.usuario_id
     LEFT JOIN modalidades m ON m.id = pa.modalidade_id
     WHERE pa.id = ? AND u.ativo = 1
     LIMIT 1`,
    [atletaId]
  );
  return rows[0] || null;
}
