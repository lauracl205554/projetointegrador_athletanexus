import mysql from 'mysql2/promise';
import { env } from './env.js';

export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.name,
  waitForConnections: true,
  connectionLimit: env.db.connectionLimit,
  namedPlaceholders: true
});

/**
 * Executa query parametrizada.
 * @param {string} sql - SQL com placeholders (? ou :nome)
 * @param {Array|object} params - parametros da query
 * @returns {Promise<Array|object>} resultado do driver
 */
export async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

export async function pingDatabase() {
  const rows = await query('SELECT 1 AS ok');
  return Array.isArray(rows) && rows[0]?.ok === 1;
}

export async function closePool() {
  await pool.end();
}
