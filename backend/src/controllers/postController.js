import { createFeedPost, getFeed, toggleFeedLike } from '../services/postService.js';

export async function getFeedPosts(req, res) {
  const viewerId = req.auth?.sub || null;
  const result = await getFeed({
    viewerId,
    page: req.query?.page,
    limit: req.query?.limit,
  });
  res.status(200).json(result);
}

export async function postFeedPost(req, res) {
  const result = await createFeedPost(req.auth.sub, req.body || {});
  res.status(201).json({ message: 'Publicação criada com sucesso.', ...result });
}

export async function postToggleLike(req, res) {
  const result = await toggleFeedLike({ userId: req.auth.sub, postId: req.params.id });
  res.status(200).json(result);
}
