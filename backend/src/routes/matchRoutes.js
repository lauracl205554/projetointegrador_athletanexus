import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { optionalAuth } from '../middlewares/optionalAuthMiddleware.js';
import {
  getMatchStatus,
  getMyMatches,
  postAcceptInterest,
  postInterest,
  postRejectInterest,
} from '../controllers/matchController.js';

export const matchRouter = Router();

matchRouter.get('/', requireAuth, asyncHandler(getMyMatches));
matchRouter.get('/status', optionalAuth, asyncHandler(getMatchStatus));
matchRouter.post('/interests', requireAuth, asyncHandler(postInterest));
matchRouter.post('/:id/accept', requireAuth, asyncHandler(postAcceptInterest));
matchRouter.post('/:id/reject', requireAuth, asyncHandler(postRejectInterest));
