import { getMyVerification, submitMyVerification } from '../services/verificationService.js';

export async function getVerificationMe(req, res) {
  const result = await getMyVerification(req.auth.sub);
  res.status(200).json(result);
}

export async function postVerificationMe(req, res) {
  const result = await submitMyVerification(req.auth.sub, req.body || {});
  res.status(200).json(result);
}
