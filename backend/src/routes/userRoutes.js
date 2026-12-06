import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { optionalAuth } from '../middlewares/optionalAuthMiddleware.js';
import {
  deleteBlockUser,
  getBlockedUsersList,
  getBlockStatusByUser,
  postBlockUser,
} from '../controllers/blockController.js';

export const userRouter = Router();

userRouter.get('/blocked', requireAuth, asyncHandler(getBlockedUsersList));
userRouter.get('/:id/block-status', optionalAuth, asyncHandler(getBlockStatusByUser));
userRouter.post('/:id/block', requireAuth, asyncHandler(postBlockUser));
userRouter.delete('/:id/block', requireAuth, asyncHandler(deleteBlockUser));
