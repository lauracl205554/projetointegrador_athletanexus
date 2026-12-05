import { env } from '../config/env.js';

export function errorMiddleware(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  const isServerError = statusCode >= 500;

  const payload = {
    error: {
      message: isServerError ? 'Erro interno do servidor.' : err.message,
      code: statusCode
    }
  };

  if (err.details) {
    payload.error.details = err.details;
  }

  if (env.nodeEnv !== 'production' && isServerError) {
    payload.error.debug = err.message;
  }

  // Log simples para desenvolvimento/TCC (evita expor stack no response).
  console.error('[api:error]', {
    method: req.method,
    path: req.originalUrl,
    statusCode,
    message: err.message
  });

  res.status(statusCode).json(payload);
}
