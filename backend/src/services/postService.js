import { createHttpError } from '../utils/httpError.js';
import { findUserById } from '../repositories/userRepository.js';
import { getUserPreferences } from '../repositories/preferencesRepository.js';
import { addLike, createPost, findPostById, listFeedPosts, removeLike } from '../repositories/postRepository.js';

const TOPICOS_PERMITIDOS = new Set([
  'conteudo_educativo','treinos','jogadas','atletas_famosos','assuntos_atuais',
  'acessibilidade_esporte','saude','jogos_partidas','bastidores','nutricao','preparacao_fisica','peneiras_seletivas'
]);

function mapDbError(error) {
  if (error && (error.code === 'ECONNREFUSED' || error.code === 'ER_ACCESS_DENIED_ERROR' || error.code === 'ENOTFOUND')) {
    return createHttpError(503, 'Banco de dados indisponível. Verifique a configuração do MySQL.', { code: error.code });
  }
  if (error && error.code === 'ER_NO_SUCH_TABLE') {
    return createHttpError(503, 'Tabela do feed não encontrada. Aplique a migration 010_feed_posts.sql.', { code: error.code });
  }
  return error;
}

function normalizePostRow(row) {
  return {
    id: row.id,
    autor: {
      id: row.autor_usuario_id,
      nome: row.autor_nome,
      username: row.autor_username,
      tipoPerfil: row.autor_tipo_perfil,
    },
    modalidade: row.modalidade_id ? { id: row.modalidade_id, nome: row.modalidade_nome } : null,
    topico: row.topico,
    conteudo: row.conteudo,
    visibilidade: row.visibilidade,
    curtidasCount: Number(row.curtidas_count || 0),
    comentariosCount: Number(row.comentarios_count || 0),
    curtidoPorMim: Boolean(Number(row.curtido_por_mim || 0)),
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
    relevancia: row.relevancia !== undefined ? Number(row.relevancia || 0) : undefined,
  };
}

function validateCreatePostPayload(payload) {
  const errors = [];
  const conteudo = String(payload?.conteudo || '').trim();
  const topicoRaw = String(payload?.topico || '').trim().toLowerCase();
  const topico = topicoRaw || null;
  const modalidadeIdRaw = payload?.modalidadeId;
  const modalidadeId = (modalidadeIdRaw === '' || modalidadeIdRaw === null || modalidadeIdRaw === undefined) ? null : Number(modalidadeIdRaw);

  if (conteudo.length < 3 || conteudo.length > 1000) {
    errors.push({ field: 'conteudo', message: 'A publicação deve ter entre 3 e 1000 caracteres.' });
  }
  if (topico && !TOPICOS_PERMITIDOS.has(topico)) {
    errors.push({ field: 'topico', message: 'Tópico inválido.' });
  }
  if (modalidadeId !== null && (!Number.isInteger(modalidadeId) || modalidadeId <= 0)) {
    errors.push({ field: 'modalidadeId', message: 'Modalidade inválida.' });
  }

  if (errors.length > 0) throw createHttpError(400, 'Dados da publicação inválidos.', errors);
  return { conteudo, topico, modalidadeId };
}

export async function createFeedPost(userId, payload) {
  try {
    const user = await findUserById(userId);
    if (!user || !user.ativo) throw createHttpError(401, 'Usuário não autenticado.');
    const data = validateCreatePostPayload(payload);
    const row = await createPost({
      autorUsuarioId: userId,
      modalidadeId: data.modalidadeId,
      topico: data.topico,
      conteudo: data.conteudo,
    });
    return { post: normalizePostRow(row) };
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function getFeed({ viewerId = null, page = 1, limit = 20 }) {
  try {
    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.min(30, Math.max(1, Number.parseInt(limit, 10) || 20));
    const offset = (safePage - 1) * safeLimit;

    let preferencia = null;
    if (viewerId) {
      try {
        preferencia = await getUserPreferences(viewerId);
      } catch (prefErr) {
        // se migration 005 não aplicada, feed ainda funciona sem personalização
        if (!(prefErr && prefErr.code === 'ER_NO_SUCH_TABLE')) throw prefErr;
      }
    }

    const rows = await listFeedPosts({ viewerId, limit: safeLimit, offset, preferencia });
    const items = rows.map(normalizePostRow);
    return {
      items,
      pagination: {
        page: safePage,
        limit: safeLimit,
        hasNext: items.length === safeLimit,
        hasPrev: safePage > 1,
      },
      personalized: Boolean(viewerId && preferencia),
    };
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function toggleFeedLike({ userId, postId }) {
  try {
    const id = Number(postId);
    if (!Number.isInteger(id) || id <= 0) throw createHttpError(400, 'ID de publicação inválido.');
    const existing = await findPostById(id, userId);
    if (!existing) throw createHttpError(404, 'Publicação não encontrada.');

    if (Number(existing.curtido_por_mim || 0) === 1) {
      await removeLike({ postId: id, userId });
    } else {
      await addLike({ postId: id, userId });
    }

    const updated = await findPostById(id, userId);
    return { post: normalizePostRow(updated) };
  } catch (error) {
    throw mapDbError(error);
  }
}
