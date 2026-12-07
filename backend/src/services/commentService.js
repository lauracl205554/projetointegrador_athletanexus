import { createHttpError } from '../utils/httpError.js';
import { findUserById } from '../repositories/userRepository.js';
import { findPostById } from '../repositories/postRepository.js';
import { isBlockedBetween } from '../repositories/blockRepository.js';
import { createComment, listCommentsByPost } from '../repositories/commentRepository.js';
import { notifyUserSafe } from './notificationService.js';

function mapDbError(error) {
  if (error && (error.code === 'ECONNREFUSED' || error.code === 'ER_ACCESS_DENIED_ERROR' || error.code === 'ENOTFOUND')) {
    return createHttpError(503, 'Banco de dados indisponível. Verifique a configuração do MySQL.', { code: error.code });
  }
  if (error && error.code === 'ER_NO_SUCH_TABLE') {
    return createHttpError(503, 'Tabela de comentários não encontrada. Aplique a migration 012_post_comentarios.sql.', { code: error.code });
  }
  return error;
}

function normalizeCommentRow(row) {
  return {
    id: row.id,
    postId: row.post_id,
    autor: {
      id: row.autor_usuario_id,
      nome: row.autor_nome,
      username: row.autor_username,
      tipoPerfil: row.autor_tipo_perfil,
    },
    conteudo: row.conteudo,
    criadoEm: row.criado_em,
  };
}

async function ensureNoBlock(a, b) {
  try {
    const blocked = await isBlockedBetween(a, b);
    if (blocked) throw createHttpError(403, 'Não é possível interagir com este conteúdo devido a bloqueio.');
  } catch (error) {
    if (error && error.code === 'ER_NO_SUCH_TABLE') return; // sem migration de bloqueio, não bloqueia por engano
    throw error;
  }
}

export async function getPostComments({ postId, viewerId = null }) {
  try {
    const id = Number(postId);
    if (!Number.isInteger(id) || id <= 0) throw createHttpError(400, 'ID de publicação inválido.');

    const post = await findPostById(id, viewerId);
    if (!post) throw createHttpError(404, 'Publicação não encontrada.');

    // Se viewer autenticado, respeita bloqueio com autor do post
    if (viewerId && Number(viewerId) !== Number(post.autor_usuario_id)) {
      await ensureNoBlock(viewerId, post.autor_usuario_id);
    }

    const rows = await listCommentsByPost({ postId: id, viewerId, limit: 100 });
    return { items: rows.map(normalizeCommentRow) };
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function createPostComment({ postId, userId, conteudo }) {
  try {
    const id = Number(postId);
    if (!Number.isInteger(id) || id <= 0) throw createHttpError(400, 'ID de publicação inválido.');

    const user = await findUserById(userId);
    if (!user || !user.ativo) throw createHttpError(401, 'Usuário não autenticado.');

    const post = await findPostById(id, userId);
    if (!post) throw createHttpError(404, 'Publicação não encontrada.');

    if (Number(userId) !== Number(post.autor_usuario_id)) {
      await ensureNoBlock(userId, post.autor_usuario_id);
    }

    const text = String(conteudo || '').trim();
    if (text.length < 1 || text.length > 500) {
      throw createHttpError(400, 'Comentário inválido.', [{ field: 'conteudo', message: 'O comentário deve ter entre 1 e 500 caracteres.' }]);
    }

    const row = await createComment({ postId: id, autorUsuarioId: userId, conteudo: text });

    if (Number(post.autor_usuario_id) !== Number(userId)) {
      const preview = text.length > 80 ? `${text.slice(0, 77)}...` : text;
      await notifyUserSafe({
        usuarioId: post.autor_usuario_id,
        tipo: 'comentario_post',
        referenciaTipo: 'post',
        referenciaId: id,
        titulo: 'Novo comentário no seu post',
        mensagem: `${user.nome} comentou: ${preview}`,
      });
    }

    return { comment: normalizeCommentRow(row) };
  } catch (error) {
    throw mapDbError(error);
  }
}
