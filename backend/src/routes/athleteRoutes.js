import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { optionalAuth } from '../middlewares/optionalAuthMiddleware.js';
import { getMyProfile, putMyProfile } from '../controllers/athleteProfileController.js';
import { getAthleteById, listAthletes } from '../controllers/athleteSearchController.js';

export const athleteRouter = Router();

athleteRouter.get('/me', requireAuth, asyncHandler(getMyProfile));
athleteRouter.put('/me', requireAuth, asyncHandler(putMyProfile));
athleteRouter.get('/', optionalAuth, asyncHandler(listAthletes));
athleteRouter.get('/:id', optionalAuth, asyncHandler(getAthleteById));
