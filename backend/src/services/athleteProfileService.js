import { createHttpError } from '../utils/httpError.js';
import { findModalidadeById } from '../repositories/modalidadeRepository.js';
import { validateAthleteProfilePayload } from '../utils/validators.js';
import {
  findProfileByUserId,
  listProfileHistorico,
  listProfileMetrics,
  listProfileValencias,
  listProfileVideos,
  upsertAthleteProfile
} from '../repositories/athleteProfileRepository.js';

function mapDbError(error) {
  if (error && (error.code === 'ECONNREFUSED' || error.code === 'ER_ACCESS_DENIED_ERROR' || error.code === 'ENOTFOUND')) {
    return createHttpError(503, 'Banco de dados indisponível. Verifique a configuração do MySQL.', { code: error.code });
  }
  if (error && error.code === 'ER_BAD_FIELD_ERROR') {
    return createHttpError(500, 'Schema do banco desatualizado. Aplique as migrations mais recentes.', { code: error.code });
  }
  return error;
}

function formatProfile(row, collections) {
  return {
    id: row.id,
    usuarioId: row.usuario_id,
    nome: row.nome_usuario,
    email: row.email_usuario,
    modalidade: row.modalidade_id ? { id: row.modalidade_id, nome: row.modalidade_nome, slug: row.modalidade_slug } : null,
    dataNascimento: row.data_nascimento,
    idade: row.idade,
    cidade: row.cidade,
    estado: row.estado,
    bio: row.bio,
    posicaoPrincipal: row.posicao_principal,
    peDominante: row.pe_dominante,
    alturaCm: row.altura_cm,
    pesoKg: row.peso_kg,
    tempoExperienciaAnos: row.tempo_experiencia_anos,
    objetivoEsportivo: row.objetivo_esportivo,
    qualificacoes: row.qualificacoes,
    disponivelParaTestes: Boolean(row.disponivel_para_testes),
    situacaoBusca: row.situacao_busca,
    videos: collections.videos.map((v) => ({
      id: v.id,
      titulo: v.titulo,
      url: v.url,
      plataforma: v.plataforma,
      tipo: v.tipo,
      publicadoEm: v.publicado_em
    })),
    metricas: collections.metricas.map((m) => ({
      id: m.id,
      nomeMetrica: m.nome_metrica,
      valor: m.valor,
      unidade: m.unidade,
      dataReferencia: m.data_referencia,
      observacao: m.observacao
    })),
    valencias: collections.valencias.map((v) => ({
      id: v.id,
      tipo: v.tipo,
      nome: v.nome,
      nivel: v.nivel
    })),
    historico: collections.historico.map((h) => ({
      id: h.id,
      organizacao: h.organizacao,
      modalidadeId: h.modalidade_id,
      categoria: h.categoria,
      posicao: h.posicao,
      inicioEm: h.inicio_em,
      fimEm: h.fim_em,
      descricao: h.descricao
    })),
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em
  };
}

export async function getMyAthleteProfile(userId) {
  try {
    const row = await findProfileByUserId(userId);
    if (!row) return null;

    const [videos, metricas, valencias, historico] = await Promise.all([
      listProfileVideos(row.id),
      listProfileMetrics(row.id),
      listProfileValencias(row.id),
      listProfileHistorico(row.id)
    ]);

    return formatProfile(row, { videos, metricas, valencias, historico });
  } catch (error) {
    throw mapDbError(error);
  }
}

export async function upsertMyAthleteProfile(user, payload) {
  if (user.tipoPerfil !== 'atleta') {
    throw createHttpError(403, 'Apenas usuários do tipo atleta podem editar este perfil.');
  }

  const data = validateAthleteProfilePayload(payload);

  try {
    if (data.modalidadeId) {
      const modalidade = await findModalidadeById(data.modalidadeId);
      if (!modalidade) {
        throw createHttpError(400, 'Modalidade inválida.', [{ field: 'modalidadeId', message: 'Selecione uma modalidade válida.' }]);
      }
    }

    await upsertAthleteProfile(user.id, data);
    const saved = await getMyAthleteProfile(user.id);
    return saved;
  } catch (error) {
    throw mapDbError(error);
  }
}
