import { verifyAuthToken } from '../utils/jwt.js';

export function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const [scheme, token] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !token) {
    req.auth = null;
    return next();
  }

  try {
    req.auth = verifyAuthToken(token);
  } catch {
    // Token inválido não bloqueia rotas públicas; segue como não autenticado.
    req.auth = null;
  }

  return next();
}
