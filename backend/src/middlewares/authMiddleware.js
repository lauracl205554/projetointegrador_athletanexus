import { createHttpError } from '../utils/httpError.js';
import { verifyAuthToken } from '../utils/jwt.js';

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const [scheme, token] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(createHttpError(401, 'Autenticação necessária.'));
  }

  try {
    const payload = verifyAuthToken(token);
    req.auth = payload;
    return next();
  } catch (error) {
    return next(createHttpError(401, 'Token inválido ou expirado.'));
  }
}
