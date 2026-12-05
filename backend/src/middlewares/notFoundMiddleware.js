import { createHttpError } from '../utils/httpError.js';

export function notFoundMiddleware(req, res, next) {
  next(createHttpError(404, 'Rota não encontrada.', { path: req.originalUrl }));
}
