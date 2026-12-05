import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getModalidades } from '../controllers/modalidadeController.js';

export const modalidadeRouter = Router();

modalidadeRouter.get('/', asyncHandler(getModalidades));
