import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { getVerificationMe, postVerificationMe } from '../controllers/verificationController.js';

export const verificationRouter = Router();

verificationRouter.get('/me', requireAuth, asyncHandler(getVerificationMe));
verificationRouter.post('/me', requireAuth, asyncHandler(postVerificationMe));
