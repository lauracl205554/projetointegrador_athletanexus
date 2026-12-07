import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import {
  getConversations,
  getMessages,
  postMessage,
  postOpenConversation,
} from '../controllers/chatController.js';

export const chatRouter = Router();

chatRouter.get('/conversations', requireAuth, asyncHandler(getConversations));
chatRouter.post('/conversations/open', requireAuth, asyncHandler(postOpenConversation));
chatRouter.get('/conversations/:id/messages', requireAuth, asyncHandler(getMessages));
chatRouter.post('/conversations/:id/messages', requireAuth, asyncHandler(postMessage));
