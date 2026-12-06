import {
  changeMyOpportunityStatus,
  createOpportunityForUser,
  getOpportunityById,
  listMyOpportunities,
  searchOpportunities,
} from '../services/opportunityService.js';

export async function postOpportunity(req, res) {
  const result = await createOpportunityForUser(req.auth.sub, req.body || {});
  res.status(201).json({ message: 'Oportunidade publicada com sucesso.', ...result });
}

export async function getOpportunities(req, res) {
  const result = await searchOpportunities(req.query);
  res.status(200).json(result);
}

export async function getOpportunity(req, res) {
  const result = await getOpportunityById(req.params.id);
  res.status(200).json(result);
}

export async function getMyOpportunities(req, res) {
  const result = await listMyOpportunities(req.auth.sub);
  res.status(200).json(result);
}

export async function patchOpportunityStatus(req, res) {
  const result = await changeMyOpportunityStatus({
    userId: req.auth.sub,
    opportunityId: req.params.id,
    status: req.body?.status,
  });
  res.status(200).json({ message: 'Status da oportunidade atualizado.', ...result });
}
