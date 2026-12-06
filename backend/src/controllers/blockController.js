import { blockUser, getBlockedUsers, getBlockStatus, unblockUser } from '../services/blockService.js';

export async function postBlockUser(req, res) {
  const result = await blockUser({
    blockerId: req.auth.sub,
    targetUserId: req.params.id,
  });
  res.status(201).json(result);
}

export async function deleteBlockUser(req, res) {
  const result = await unblockUser({
    blockerId: req.auth.sub,
    targetUserId: req.params.id,
  });
  res.status(200).json(result);
}

export async function getBlockedUsersList(req, res) {
  const result = await getBlockedUsers(req.auth.sub);
  res.status(200).json(result);
}

export async function getBlockStatusByUser(req, res) {
  const result = await getBlockStatus({
    viewerId: req.auth?.sub || null,
    targetUserId: req.params.id,
  });
  res.status(200).json(result);
}
