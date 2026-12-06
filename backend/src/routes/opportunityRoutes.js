import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import {
  getMyOpportunities,
  getOpportunities,
  getOpportunity,
  patchOpportunityStatus,
  postOpportunity,
} from '../controllers/opportunityController.js';

export const opportunityRouter = Router();

opportunityRouter.get('/', asyncHandler(getOpportunities));
opportunityRouter.get('/mine', requireAuth, asyncHandler(getMyOpportunities));
opportunityRouter.get('/:id', asyncHandler(getOpportunity));
opportunityRouter.post('/', requireAuth, asyncHandler(postOpportunity));
opportunityRouter.patch('/:id/status', requireAuth, asyncHandler(patchOpportunityStatus));
