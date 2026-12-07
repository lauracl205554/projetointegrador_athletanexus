import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { optionalAuth } from '../middlewares/optionalAuthMiddleware.js';
import { getFeedPosts, postFeedPost, postToggleLike } from '../controllers/postController.js';
import { getComments, postComment } from '../controllers/commentController.js';

export const postRouter = Router();

postRouter.get('/', optionalAuth, asyncHandler(getFeedPosts));
postRouter.post('/', requireAuth, asyncHandler(postFeedPost));
postRouter.post('/:id/like', requireAuth, asyncHandler(postToggleLike));
postRouter.get('/:id/comments', optionalAuth, asyncHandler(getComments));
postRouter.post('/:id/comments', requireAuth, asyncHandler(postComment));
