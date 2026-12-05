import { getMyAthleteProfile, upsertMyAthleteProfile } from '../services/athleteProfileService.js';

export async function getMyProfile(req, res) {
  const profile = await getMyAthleteProfile(req.auth.sub);
  res.status(200).json({ profile });
}

export async function putMyProfile(req, res) {
  const user = { id: req.auth.sub, tipoPerfil: req.auth.tipoPerfil };
  const profile = await upsertMyAthleteProfile(user, req.body);
  res.status(200).json({
    message: 'Perfil salvo com sucesso.',
    profile
  });
}
