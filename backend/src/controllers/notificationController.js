import { getMyNotifications, getUnreadCount, readAllNotifications, readOneNotification } from '../services/notificationService.js';

export async function getNotifications(req, res) {
  const result = await getMyNotifications(req.auth.sub);
  res.status(200).json(result);
}

export async function getNotificationsUnreadCount(req, res) {
  const result = await getUnreadCount(req.auth.sub);
  res.status(200).json(result);
}

export async function postReadNotification(req, res) {
  const result = await readOneNotification({ userId: req.auth.sub, notificationId: req.params.id });
  res.status(200).json(result);
}

export async function postReadAllNotifications(req, res) {
  const result = await readAllNotifications(req.auth.sub);
  res.status(200).json(result);
}
