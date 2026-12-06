import { createHttpError } from '../utils/httpError.js';
import { findUserById } from '../repositories/userRepository.js';
import { findVerificationByUserId, upsertVerification } from '../repositories/verificationRepository.js';
import { isValidCNPJ, isValidCPF, normalizeDocumentNumber } from '../utils/documentValidators.js';

function mapDbError(error) {
  if (error && (error.code === 'ECONNREFUSED' || error.code === 'ER_ACCESS_DENIED_ERROR' || error.code === 'ENOTFOUND')) {
    return createHttpError(503, 'Banco de dados indisponível. Verifique a configuração do MySQL.', { code: error.code });
  }
  if (error && error.code === 'ER_NO_SUCH_TABLE') {
    return createHttpError(503, 'Tabela de verificação não encontrada. Aplique a migration 008_usuario_verificacoes.sql.', { code: error.code });
  }
  return error;
}

function maskDocument(tipo, numero) {
  const digits = normalizeDocumentNumber(numero);
  if (!digits) return null;
  if (tipo === 'cpf') return `***.***.***-${digits.slice(-2)}`;
  if (tipo === 'cnpj') return `**.***.***/****-${digits.slice(-2)}`;
  return null;
}

function toDto(row) {
  if (!row) {
    return {
      status: 'nao_enviado',
      tipoDocumento: null,
      tipoOrganizacao: null,
      nomeLegal: null,
      documentoMascara: null,
      enviadoEm: null,
      verificadoEm: null,
      observacao: null,
    };
  }
  return {
    status: row.status,
    tipoDocumento: row.tipo_documento,
    tipoOrganizacao: row.tipo_organizacao,
    nomeLegal: row.nome_legal,
    documentoMascara: maskDocument(row.tipo_documento, row.documento_numero),
    enviadoEm: row.enviado_em,
    verificadoEm: row.verificado_em,
    observacao: row.observacao,
  };
}

function normalizeTipoOrganizacao(value) {
  const v = String(value || '').trim().toLowerCase();
  if (!v) return null;
  if (['clube_formal', 'time_amador', 'pessoa_fisica'].includes(v)) return v;
  return '__invalid__';
}

function normalizeTipoDocumento(value) {
  const v = String(value || '').trim().toLowerCase();
  if (!v) return null;
  if (['cpf', 'cnpj'].includes(v)) return v;
  return '__invalid__';
}

export function getVerificationRulesForUserType(tipoPerfil) {
  if (tipoPerfil === 'clube') {
    return {
      requiredToPublish: true,
      optionalForProfile: false,
      allowedDocuments: ['cpf', 'cnpj'],
      message: 'Clubes/times devem enviar verificação para publicar oportunidades. Clube formal: CNPJ. Time amador: CPF (ou CNPJ, se tiver).',
    };
  }
  if (['treinador', 'olheiro'].includes(tipoPerfil)) {
    return {
      requiredToPublish: true,
      requiredToRecruit: true,
      optionalForProfile: true,
      allowedDocuments: ['cpf', 'cnpj'],
      message: 'Verificação opcional no perfil, mas obrigatória para atuar procurando/contratando (enviar interesses ou publicar oportunidades).',
    };
  }
  if (tipoPerfil === 'atleta') {
    return {
      requiredToPublish: false,
      requiredToRecruit: false,
      optionalForProfile: true,
      allowedDocuments: ['cpf', 'cnpj'],
      message: 'Verificação opcional para atletas. Pode ser solicitada para ações de contratação no futuro.',
    };
  }
  return {
    requiredToPublish: false,
    optionalForProfile: true,
    allowedDocuments: ['cpf', 'cnpj'],
    message: 'Verificação opcional.',
  };
}

export async function getMyVerification(userId) {
  try {
    const user = await findUserById(userId);
    if (!user) throw createHttpError(404, 'Usuário não encontrado.');
    const row = await findVerificationByUserId(userId);
    return {
      verification: toDto(row),
      rules: getVerificationRulesForUserType(user.tipo_perfil),
    };
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function submitMyVerification(userId, payload) {
  try {
    const user = await findUserById(userId);
    if (!user) throw createHttpError(404, 'Usuário não encontrado.');

    const tipoOrganizacao = normalizeTipoOrganizacao(payload?.tipoOrganizacao);
    let tipoDocumento = normalizeTipoDocumento(payload?.tipoDocumento);
    const documentoNumero = normalizeDocumentNumber(payload?.documentoNumero);
    const nomeLegal = String(payload?.nomeLegal || '').trim().slice(0, 160) || null;

    const errors = [];
    if (tipoOrganizacao === '__invalid__') errors.push({ field: 'tipoOrganizacao', message: 'Tipo de organização inválido.' });
    if (tipoDocumento === '__invalid__') errors.push({ field: 'tipoDocumento', message: 'Tipo de documento inválido.' });

    // Regras por tipo de usuário
    if (user.tipo_perfil === 'clube') {
      const org = tipoOrganizacao || 'clube_formal';
      if (!['clube_formal', 'time_amador'].includes(org)) {
        errors.push({ field: 'tipoOrganizacao', message: 'Selecione clube formal ou time amador.' });
      }
      if (org === 'clube_formal') {
        if (tipoDocumento && tipoDocumento !== 'cnpj') {
          errors.push({ field: 'tipoDocumento', message: 'Clubes formais devem usar CNPJ.' });
        }
        tipoDocumento = 'cnpj';
        if (!isValidCNPJ(documentoNumero)) errors.push({ field: 'documentoNumero', message: 'CNPJ inválido.' });
      } else {
        // time amador: aceita CPF (ou CNPJ se informado)
        if (!tipoDocumento) tipoDocumento = 'cpf';
        if (tipoDocumento === 'cpf' && !isValidCPF(documentoNumero)) errors.push({ field: 'documentoNumero', message: 'CPF inválido.' });
        if (tipoDocumento === 'cnpj' && !isValidCNPJ(documentoNumero)) errors.push({ field: 'documentoNumero', message: 'CNPJ inválido.' });
      }
      if (errors.length > 0) throw createHttpError(400, 'Dados de verificação inválidos.', errors);
      const saved = await upsertVerification({
        userId,
        tipoDocumento,
        documentoNumero,
        tipoOrganizacao: org,
        nomeLegal,
        status: 'pendente',
      });
      return { verification: toDto(saved), rules: getVerificationRulesForUserType(user.tipo_perfil), message: 'Verificação enviada para análise.' };
    }

    // atleta / treinador / olheiro / admirador (opcional, mas se enviar precisa ser válido)
    const org = tipoOrganizacao || 'pessoa_fisica';
    if (!['pessoa_fisica', 'clube_formal', 'time_amador'].includes(org)) {
      errors.push({ field: 'tipoOrganizacao', message: 'Tipo de organização inválido.' });
    }
    if (!tipoDocumento) {
      errors.push({ field: 'tipoDocumento', message: 'Selecione o tipo de documento (CPF ou CNPJ).' });
    }
    if (tipoDocumento === 'cpf' && !isValidCPF(documentoNumero)) {
      errors.push({ field: 'documentoNumero', message: 'CPF inválido.' });
    }
    if (tipoDocumento === 'cnpj' && !isValidCNPJ(documentoNumero)) {
      errors.push({ field: 'documentoNumero', message: 'CNPJ inválido.' });
    }

    if (errors.length > 0) throw createHttpError(400, 'Dados de verificação inválidos.', errors);

    const saved = await upsertVerification({
      userId,
      tipoDocumento,
      documentoNumero,
      tipoOrganizacao: org,
      nomeLegal,
      status: 'pendente',
    });

    return {
      verification: toDto(saved),
      rules: getVerificationRulesForUserType(user.tipo_perfil),
      message: 'Verificação enviada para análise.',
    };
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function assertUserCanActAsRecruiterOrPublisher(userId) {
  const user = await findUserById(userId);
  if (!user || !user.ativo) throw createHttpError(401, 'Usuário não autenticado.');

  if (user.tipo_perfil === 'atleta' || user.tipo_perfil === 'admirador') {
    throw createHttpError(403, 'Seu tipo de perfil não permite esta ação.');
  }

  // treinadores/olheiros/clubes: exigem verificação enviada ou verificada para atuar
  let verification;
  try {
    verification = await findVerificationByUserId(userId);
  } catch (error) {
    if (error && error.code === 'ER_NO_SUCH_TABLE') {
      throw createHttpError(503, 'Verificação indisponível no momento. Aplique a migration 008_usuario_verificacoes.sql.');
    }
    throw error;
  }

  const status = verification?.status || 'nao_enviado';
  if (!['pendente', 'verificado'].includes(status)) {
    const msg = user.tipo_perfil === 'clube'
      ? 'Para publicar oportunidades, o clube/time precisa enviar a verificação (CPF para time amador ou CNPJ para clube formal).'
      : 'Para atuar procurando/contratando, envie sua verificação (CPF ou CNPJ). Ela é opcional no perfil, mas obrigatória para esta ação.';
    throw createHttpError(403, msg, { code: 'VERIFICATION_REQUIRED', verificationStatus: status });
  }

  return { user, verificationStatus: status };
}
