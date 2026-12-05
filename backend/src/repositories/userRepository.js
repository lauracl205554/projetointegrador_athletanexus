import { query } from '../config/database.js';

export async function findUserByEmail(email) {
  const rows = await query(
    `SELECT id, nome, username, email, senha_hash, tipo_perfil, ativo, criado_em
     FROM usuarios
     WHERE email = ?
     LIMIT 1`,
    [email]
  );
  return rows[0] || null;
}

export async function findUserByUsername(username) {
  const rows = await query(
    `SELECT id, nome, username, email, tipo_perfil, ativo, criado_em
     FROM usuarios
     WHERE username = ?
     LIMIT 1`,
    [username]
  );
  return rows[0] || null;
}

export async function findUserById(id) {
  const rows = await query(
    `SELECT id, nome, username, email, tipo_perfil, ativo, criado_em, atualizado_em
     FROM usuarios
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

export async function createUser({ nome, username, email, senhaHash, tipoPerfil }) {
  const result = await query(
    `INSERT INTO usuarios (nome, username, email, senha_hash, tipo_perfil)
     VALUES (?, ?, ?, ?, ?)`,
    [nome, username, email, senhaHash, tipoPerfil]
  );

  return {
    id: result.insertId,
    nome,
    username,
    email,
    tipo_perfil: tipoPerfil
  };
}
