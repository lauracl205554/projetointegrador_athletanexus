import { checkHealth } from '../services/healthService.js';

export function getHealth(req, res) {
  const data = checkHealth();
  res.status(200).json(data);
}
