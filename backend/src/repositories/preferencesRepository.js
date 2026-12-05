import { pool, query } from '../config/database.js';

const TOPICOS_PERMITIDOS = new Set([
  'conteudo_educativo',
  'treinos',
  'jogadas',
  'atletas_famosos',
  'assuntos_atuais',
  'acessibilidade_esporte',
  'saude',
  'jogos_partidas',
  'bastidores',
  'nutricao',
  'preparacao_fisica',
  'peneiras_seletivas'
]);

export function getTopicosPermitidos() {
  return [...TOPICOS_PERMITIDOS];
}

export async function saveUserPreferences(userId, preferences) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await conn.execute(
      `INSERT INTO usuario_preferencias (usuario_id, onboarding_concluido)
       VALUES (?, 1)
       ON DUPLICATE KEY UPDATE onboarding_concluido = VALUES(onboarding_concluido), atualizado_em = CURRENT_TIMESTAMP`,
      [userId]
    );

    await conn.execute('DELETE FROM usuario_topicos WHERE usuario_id = ?', [userId]);
    for (const topico of preferences.topicos || []) {
      if (!TOPICOS_PERMITIDOS.has(topico)) continue;
      await conn.execute(
        'INSERT IGNORE INTO usuario_topicos (usuario_id, topico) VALUES (?, ?)',
        [userId, topico]
      );
    }

    await conn.execute('DELETE FROM usuario_palavras_chave WHERE usuario_id = ?', [userId]);
    for (const palavra of preferences.palavrasInteresse || []) {
      await conn.execute(
        'INSERT IGNORE INTO usuario_palavras_chave (usuario_id, tipo, palavra) VALUES (?, ?, ?)',
        [userId, 'interesse', palavra]
      );
    }
    for (const palavra of preferences.palavrasOcultar || []) {
      await conn.execute(
        'INSERT IGNORE INTO usuario_palavras_chave (usuario_id, tipo, palavra) VALUES (?, ?, ?)',
        [userId, 'ocultar', palavra]
      );
    }

    await conn.execute('DELETE FROM usuario_modalidades_preferidas WHERE usuario_id = ?', [userId]);
    for (const modalidadeId of preferences.modalidadesPreferidas || []) {
      await conn.execute(
        'INSERT IGNORE INTO usuario_modalidades_preferidas (usuario_id, modalidade_id) VALUES (?, ?)',
        [userId, modalidadeId]
      );
    }

    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

export async function getUserPreferences(userId) {
  const [prefRows, topicos, palavras, modalidades] = await Promise.all([
    query('SELECT usuario_id, onboarding_concluido, atualizado_em FROM usuario_preferencias WHERE usuario_id = ? LIMIT 1', [userId]),
    query('SELECT topico FROM usuario_topicos WHERE usuario_id = ? ORDER BY topico ASC', [userId]),
    query('SELECT tipo, palavra FROM usuario_palavras_chave WHERE usuario_id = ? ORDER BY palavra ASC', [userId]),
    query(
      `SELECT m.id, m.nome, m.slug
       FROM usuario_modalidades_preferidas ump
       INNER JOIN modalidades m ON m.id = ump.modalidade_id
       WHERE ump.usuario_id = ?
       ORDER BY m.nome ASC`,
      [userId]
    )
  ]);

  const pref = prefRows[0] || null;
  return {
    onboardingConcluido: Boolean(pref?.onboarding_concluido),
    topicos: topicos.map((t) => t.topico),
    palavrasInteresse: palavras.filter((p) => p.tipo === 'interesse').map((p) => p.palavra),
    palavrasOcultar: palavras.filter((p) => p.tipo === 'ocultar').map((p) => p.palavra),
    modalidadesPreferidas: modalidades
  };
}
