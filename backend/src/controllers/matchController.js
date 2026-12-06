import { acceptInterest, createInterest, getMatchStatusForAthleteUser, listMyMatches, rejectInterest } from '../services/matchService.js';

export async function postInterest(req, res) {
  const result = await createInterest({
    recruiterUserId: req.auth.sub,
    athleteUserId: req.body?.atletaUsuarioId,
    mensagem: req.body?.mensagem,
  });

  const status = result.created ? 201 : 200;
  res.status(status).json({
    message: result.message || (result.reopened ? 'Interesse reenviado com sucesso.' : 'Interesse enviado com sucesso.'),
    ...result,
  });
}

export async function getMyMatches(req, res) {
  const result = await listMyMatches(req.auth.sub);
  res.status(200).json(result);
}

export async function postAcceptInterest(req, res) {
  const result = await acceptInterest({ athleteUserId: req.auth.sub, matchId: req.params.id });
  res.status(200).json({ message: 'Match confirmado!', ...result });
}

export async function postRejectInterest(req, res) {
  const result = await rejectInterest({ athleteUserId: req.auth.sub, matchId: req.params.id });
  res.status(200).json({ message: 'Interesse recusado.', ...result });
}

export async function getMatchStatus(req, res) {
  const result = await getMatchStatusForAthleteUser({
    viewer: req.auth ? { sub: req.auth.sub, tipoPerfil: req.auth.tipoPerfil } : null,
    athleteUserId: req.query?.atletaUsuarioId,
  });
  res.status(200).json(result);
}
