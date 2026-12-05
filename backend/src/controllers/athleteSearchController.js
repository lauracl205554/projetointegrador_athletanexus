import { getPublicAthleteProfile, searchAthleteProfiles } from '../services/athleteSearchService.js';

export async function listAthletes(req, res) {
  const result = await searchAthleteProfiles(req.query);
  res.status(200).json(result);
}

export async function getAthleteById(req, res) {
  const profile = await getPublicAthleteProfile(req.params.id);
  res.status(200).json({ profile });
}
