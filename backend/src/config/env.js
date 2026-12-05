import dotenv from 'dotenv';

dotenv.config();

function toNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: toNumber(process.env.PORT, 3000),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: toNumber(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    name: process.env.DB_NAME || 'athletanexus',
    connectionLimit: toNumber(process.env.DB_CONN_LIMIT, 10)
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'dev_jwt_secret_trocar_em_producao',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  }
};
