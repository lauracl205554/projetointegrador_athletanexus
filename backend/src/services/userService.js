import { createHttpError } from '../utils/httpError.js';
import { findUserById } from '../repositories/userRepository.js';

export async function getCurrentUser(userId) {
  const user = await findUserById(userId);
  if (!user || !user.ativo) {
    throw createHttpError(404, 'Usuário não encontrado.');
  }
  return {
    id: user.id,
    nome: user.nome,
    username: user.username,
    email: user.email,
    tipoPerfil: user.tipo_perfil,
    criadoEm: user.criado_em
  };
}
