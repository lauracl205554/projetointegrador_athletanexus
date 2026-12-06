import { query } from '../config/database.js';

export async function findVerificationByUserId(userId) {
  const rows = await query(
    `SELECT
      id,
      usuario_id,
      tipo_documento,
      documento_numero,
      tipo_organizacao,
      nome_legal,
      status,
      observacao,
      enviado_em,
      verificado_em,
      criado_em,
      atualizado_em
     FROM usuario_verificacoes
     WHERE usuario_id = ?
     LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

export async function upsertVerification({
  userId,
  tipoDocumento,
  documentoNumero,
  tipoOrganizacao,
  nomeLegal,
  status,
  observacao = null,
}) {
  await query(
    `INSERT INTO usuario_verificacoes (
      usuario_id, tipo_documento, documento_numero, tipo_organizacao, nome_legal, status, observacao, enviado_em, verificado_em
    ) VALUES (?, ?, ?, ?, ?, ?, ?, CASE WHEN ? = 'pendente' THEN CURRENT_TIMESTAMP ELSE NULL END, CASE WHEN ? = 'verificado' THEN CURRENT_TIMESTAMP ELSE NULL END)
    ON DUPLICATE KEY UPDATE
      tipo_documento = VALUES(tipo_documento),
      documento_numero = VALUES(documento_numero),
      tipo_organizacao = VALUES(tipo_organizacao),
      nome_legal = VALUES(nome_legal),
      status = VALUES(status),
      observacao = VALUES(observacao),
      enviado_em = CASE
        WHEN VALUES(status) IN ('pendente', 'verificado') AND usuario_verificacoes.enviado_em IS NULL THEN CURRENT_TIMESTAMP
        WHEN VALUES(status) IN ('pendente', 'verificado') THEN usuario_verificacoes.enviado_em
        ELSE NULL
      END,
      verificado_em = CASE WHEN VALUES(status) = 'verificado' THEN CURRENT_TIMESTAMP ELSE NULL END,
      atualizado_em = CURRENT_TIMESTAMP`,
    [userId, tipoDocumento, documentoNumero, tipoOrganizacao, nomeLegal, status, observacao, status, status]
  );
  return findVerificationByUserId(userId);
}
