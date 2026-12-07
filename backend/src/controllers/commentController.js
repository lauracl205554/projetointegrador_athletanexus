import { createPostComment, getPostComments } from '../services/commentService.js';

export async function getComments(req, res) {
  const viewerId = req.auth?.sub || null;
  const result = await getPostComments({ postId: req.params.id, viewerId });
  res.status(200).json(result);
}

export async function postComment(req, res) {
  const result = await createPostComment({
    postId: req.params.id,
    userId: req.auth.sub,
    conteudo: req.body?.conteudo,
  });
  res.status(201).json({ message: 'Comentário publicado.', ...result });
}
