import { pool, query } from '../config/database.js';

function boolToTinyInt(value, defaultValue = 0) {
  if (value === undefined || value === null) return defaultValue;
  return value ? 1 : 0;
}

function toDateOrNull(value) {
  if (!value) return null;
  return value;
}

function normalizeMetricValue(value) {
  if (value === '' || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export async function findProfileByUserId(userId) {
  const rows = await query(
    `SELECT
      pa.id, pa.usuario_id, pa.modalidade_id, m.nome AS modalidade_nome, m.slug AS modalidade_slug,
      pa.data_nascimento, pa.idade, pa.cidade, pa.estado, pa.bio, pa.posicao_principal, pa.pe_dominante,
      pa.altura_cm, pa.peso_kg, pa.tempo_experiencia_anos, pa.objetivo_esportivo, pa.qualificacoes,
      pa.disponivel_para_testes, pa.situacao_busca,
      pa.criado_em, pa.atualizado_em,
      u.nome AS nome_usuario, u.email AS email_usuario
     FROM perfis_atleta pa
     INNER JOIN usuarios u ON u.id = pa.usuario_id
     LEFT JOIN modalidades m ON m.id = pa.modalidade_id
     WHERE pa.usuario_id = ?
     LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

export async function listProfileVideos(atletaId) {
  return query(
    `SELECT id, titulo, url, plataforma, tipo, publicado_em
     FROM atleta_videos
     WHERE atleta_id = ?
     ORDER BY id DESC`,
    [atletaId]
  );
}

export async function listProfileMetrics(atletaId) {
  return query(
    `SELECT id, nome_metrica, valor, unidade, data_referencia, observacao
     FROM atleta_metricas
     WHERE atleta_id = ?
     ORDER BY id DESC`,
    [atletaId]
  );
}

export async function listProfileValencias(atletaId) {
  return query(
    `SELECT id, tipo, nome, nivel
     FROM atleta_valencias
     WHERE atleta_id = ?
     ORDER BY id DESC`,
    [atletaId]
  );
}

export async function listProfileHistorico(atletaId) {
  return query(
    `SELECT id, organizacao, modalidade_id, categoria, posicao, inicio_em, fim_em, descricao
     FROM atleta_historico_esportivo
     WHERE atleta_id = ?
     ORDER BY id DESC`,
    [atletaId]
  );
}

export async function upsertAthleteProfile(userId, profile) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existingRows] = await conn.execute(
      'SELECT id FROM perfis_atleta WHERE usuario_id = ? LIMIT 1',
      [userId]
    );
    const existing = existingRows[0] || null;

    const params = [
      profile.modalidadeId,
      toDateOrNull(profile.dataNascimento),
      profile.idade,
      profile.cidade,
      profile.estado,
      profile.bio,
      profile.posicaoPrincipal,
      profile.peDominante,
      profile.alturaCm,
      profile.pesoKg,
      profile.tempoExperienciaAnos,
      profile.objetivoEsportivo,
      profile.qualificacoes,
      boolToTinyInt(profile.disponivelParaTestes, 1),
      profile.situacaoBusca
    ];

    let atletaId;
    if (existing) {
      atletaId = existing.id;
      await conn.execute(
        `UPDATE perfis_atleta SET
          modalidade_id = ?, data_nascimento = ?, idade = ?, cidade = ?, estado = ?, bio = ?,
          posicao_principal = ?, pe_dominante = ?, altura_cm = ?, peso_kg = ?, tempo_experiencia_anos = ?,
          objetivo_esportivo = ?, qualificacoes = ?, disponivel_para_testes = ?, situacao_busca = ?
         WHERE id = ?`,
        [...params, atletaId]
      );
    } else {
      const [insertResult] = await conn.execute(
        `INSERT INTO perfis_atleta (
          usuario_id, modalidade_id, data_nascimento, idade, cidade, estado, bio,
          posicao_principal, pe_dominante, altura_cm, peso_kg, tempo_experiencia_anos,
          objetivo_esportivo, qualificacoes, disponivel_para_testes, situacao_busca
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [userId, ...params]
      );
      atletaId = insertResult.insertId;
    }

    // Estratégia simples para MVP: substitui coleções filhas ao salvar.
    await conn.execute('DELETE FROM atleta_videos WHERE atleta_id = ?', [atletaId]);
    for (const video of profile.videos || []) {
      await conn.execute(
        `INSERT INTO atleta_videos (atleta_id, titulo, url, plataforma, tipo, publicado_em)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [atletaId, video.titulo, video.url, video.plataforma, video.tipo, toDateOrNull(video.publicadoEm)]
      );
    }

    await conn.execute('DELETE FROM atleta_metricas WHERE atleta_id = ?', [atletaId]);
    for (const metrica of profile.metricas || []) {
      await conn.execute(
        `INSERT INTO atleta_metricas (atleta_id, nome_metrica, valor, unidade, data_referencia, observacao)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [atletaId, metrica.nomeMetrica, normalizeMetricValue(metrica.valor), metrica.unidade, toDateOrNull(metrica.dataReferencia), metrica.observacao]
      );
    }

    await conn.execute('DELETE FROM atleta_valencias WHERE atleta_id = ?', [atletaId]);
    for (const valencia of profile.valencias || []) {
      await conn.execute(
        `INSERT INTO atleta_valencias (atleta_id, tipo, nome, nivel)
         VALUES (?, ?, ?, ?)`,
        [atletaId, valencia.tipo, valencia.nome, valencia.nivel]
      );
    }

    await conn.execute('DELETE FROM atleta_historico_esportivo WHERE atleta_id = ?', [atletaId]);
    for (const item of profile.historico || []) {
      await conn.execute(
        `INSERT INTO atleta_historico_esportivo
          (atleta_id, organizacao, modalidade_id, categoria, posicao, inicio_em, fim_em, descricao)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [atletaId, item.organizacao, item.modalidadeId, item.categoria, item.posicao, toDateOrNull(item.inicioEm), toDateOrNull(item.fimEm), item.descricao]
      );
    }

    await conn.commit();
    return atletaId;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
