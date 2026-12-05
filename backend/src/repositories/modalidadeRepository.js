import { query } from '../config/database.js';

export async function listModalidades() {
  return query(
    `SELECT id, nome, slug
     FROM modalidades
     WHERE ativo = 1
     ORDER BY nome ASC`
  );
}

export async function findModalidadeById(id) {
  const rows = await query(
    `SELECT id, nome, slug
     FROM modalidades
     WHERE id = ? AND ativo = 1
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}
