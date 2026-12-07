import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { getNotifications, getNotificationsUnreadCount, postReadAllNotifications, postReadNotification } from '../controllers/notificationController.js';

export const notificationRouter = Router();

notificationRouter.get('/', requireAuth, asyncHandler(getNotifications));
notificationRouter.get('/unread-count', requireAuth, asyncHandler(getNotificationsUnreadCount));
notificationRouter.post('/read-all', requireAuth, asyncHandler(postReadAllNotifications));
notificationRouter.post('/:id/read', requireAuth, asyncHandler(postReadNotification));
