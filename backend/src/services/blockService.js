import { createHttpError } from '../utils/httpError.js';
import { findUserById } from '../repositories/userRepository.js';
import { createBlock, deleteBlock, findBlock, listBlockedUsersByBlocker } from '../repositories/blockRepository.js';

function parseTargetUserId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw createHttpError(400, 'ID de usuário inválido.');
  }
  return id;
}

async function ensureTargetUserExists(targetUserId) {
  const user = await findUserById(targetUserId);
  if (!user || !user.ativo) {
    throw createHttpError(404, 'Usuário não encontrado.');
  }
  return user;
}

export async function blockUser({ blockerId, targetUserId }) {
  const targetId = parseTargetUserId(targetUserId);
  if (blockerId === targetId) {
    throw createHttpError(400, 'Você não pode bloquear a si mesmo.');
  }

  const target = await ensureTargetUserExists(targetId);
  const block = await createBlock(blockerId, targetId);

  return {
    blocked: true,
    block: {
      id: block.id,
      blockerId,
      blockedId: targetId,
      createdAt: block.criado_em,
    },
    user: {
      id: target.id,
      nome: target.nome,
      username: target.username,
      tipoPerfil: target.tipo_perfil,
    },
  };
}

export async function unblockUser({ blockerId, targetUserId }) {
  const targetId = parseTargetUserId(targetUserId);
  if (blockerId === targetId) {
    throw createHttpError(400, 'Você não pode desbloquear a si mesmo.');
  }

  await ensureTargetUserExists(targetId);
  const existed = await findBlock(blockerId, targetId);
  if (!existed) {
    throw createHttpError(404, 'Bloqueio não encontrado.');
  }

  await deleteBlock(blockerId, targetId);
  return { blocked: false, blockedId: targetId };
}

export async function getBlockedUsers(blockerId) {
  const items = await listBlockedUsersByBlocker(blockerId);
  return {
    items: items.map((row) => ({
      blockId: row.bloqueio_id,
      user: {
        id: row.usuario_id,
        nome: row.nome,
        username: row.username,
        tipoPerfil: row.tipo_perfil,
      },
      createdAt: row.criado_em,
    })),
  };
}

export async function getBlockStatus({ viewerId, targetUserId }) {
  const targetId = parseTargetUserId(targetUserId);
  if (!viewerId) {
    return { targetUserId: targetId, blockedByMe: false, blockedMe: false };
  }
  const [blockedByMe, blockedMe] = await Promise.all([
    findBlock(viewerId, targetId),
    findBlock(targetId, viewerId),
  ]);
  return {
    targetUserId: targetId,
    blockedByMe: Boolean(blockedByMe),
    blockedMe: Boolean(blockedMe),
  };
}
