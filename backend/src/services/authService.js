import bcrypt from 'bcryptjs';
import { createHttpError } from '../utils/httpError.js';
import { signAuthToken } from '../utils/jwt.js';
import { validateLoginPayload, validateRegisterPayload } from '../utils/validators.js';
import { createUser, findUserByEmail, findUserByUsername } from '../repositories/userRepository.js';
import { saveUserPreferences } from '../repositories/preferencesRepository.js';
import { validatePreferencesPayload } from '../utils/validators.js';

function toPublicUser(user) {
  return {
    id: user.id,
    nome: user.nome,
    username: user.username,
    email: user.email,
    tipoPerfil: user.tipo_perfil
  };
}

function mapDbError(error) {
  // Erro comum quando MySQL não está acessível ou credenciais inválidas.
  if (error && (error.code === 'ECONNREFUSED' || error.code === 'ER_ACCESS_DENIED_ERROR' || error.code === 'ENOTFOUND')) {
    return createHttpError(503, 'Banco de dados indisponível. Verifique a configuração do MySQL.', { code: error.code });
  }
  if (error && error.code === 'ER_DUP_ENTRY') {
    const msg = String(error.sqlMessage || '');
    if (msg.includes('username') || msg.includes('uk_usuarios_username')) {
      return createHttpError(409, 'Nome de usuário já está em uso.', [{ field: 'username', message: 'Este @usuário já está em uso.' }]);
    }
    return createHttpError(409, 'E-mail já cadastrado.', [{ field: 'email', message: 'Este e-mail já está cadastrado.' }]);
  }
  return error;
}

export async function registerUser(payload) {
  const data = validateRegisterPayload(payload);
  const preferences = validatePreferencesPayload(payload?.preferencias);

  try {
    const existingEmail = await findUserByEmail(data.email);
    if (existingEmail) {
      throw createHttpError(409, 'E-mail já cadastrado.', [{ field: 'email', message: 'Este e-mail já está cadastrado.' }]);
    }

    const existingUsername = await findUserByUsername(data.username);
    if (existingUsername) {
      throw createHttpError(409, 'Nome de usuário já está em uso.', [{ field: 'username', message: 'Este @usuário já está em uso.' }]);
    }

    const senhaHash = await bcrypt.hash(data.senha, 10);
    const created = await createUser({
      nome: data.nome,
      username: data.username,
      email: data.email,
      senhaHash,
      tipoPerfil: data.tipoPerfil
    });

    // Salva preferências (onboarding). Se falhar por tabela inexistente, orienta migration.
    try {
      await saveUserPreferences(created.id, preferences);
    } catch (prefError) {
      // Se o usuário já foi criado mas migration de preferências não foi aplicada,
      // não bloqueia o cadastro: apenas loga o aviso.
      if (!(prefError && prefError.code === 'ER_NO_SUCH_TABLE')) {
        throw prefError;
      }
      console.warn('[auth] tabela de preferencias ausente; aplique a migration 005.');
    }

    const user = toPublicUser(created);
    const token = signAuthToken(created);

    return { user, token };
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function loginUser(payload) {
  const data = validateLoginPayload(payload);

  try {
    const user = await findUserByEmail(data.email);
    if (!user || !user.ativo) {
      throw createHttpError(401, 'E-mail ou senha inválidos.');
    }

    const senhaConfere = await bcrypt.compare(data.senha, user.senha_hash);
    if (!senhaConfere) {
      throw createHttpError(401, 'E-mail ou senha inválidos.');
    }

    const publicUser = toPublicUser(user);
    const token = signAuthToken(user);

    return { user: publicUser, token };
  } catch (error) {
    throw mapDbError(error);
  }
}
