import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function signAuthToken(user) {
  const payload = {
    sub: String(user.id),
    email: user.email,
    tipoPerfil: user.tipo_perfil || user.tipoPerfil
  };

  return jwt.sign(payload, env.jwt.secret, {
    expiresIn: env.jwt.expiresIn
  });
}

export function verifyAuthToken(token) {
  return jwt.verify(token, env.jwt.secret);
}
