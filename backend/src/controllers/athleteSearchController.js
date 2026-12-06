import { getPublicAthleteProfile, searchAthleteProfiles } from '../services/athleteSearchService.js';

export async function listAthletes(req, res) {
  const viewerId = req.auth?.sub || null;
  const result = await searchAthleteProfiles(req.query, viewerId);
  res.status(200).json(result);
}

export async function getAthleteById(req, res) {
  const viewerId = req.auth?.sub || null;
  const profile = await getPublicAthleteProfile(req.params.id, viewerId);
  res.status(200).json({ profile });
}
