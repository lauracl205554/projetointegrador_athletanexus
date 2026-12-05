import { getHealthStatus } from '../repositories/healthRepository.js';

export function checkHealth() {
  // Health check independente do banco para permitir subida do backend sem MySQL configurado.
  return getHealthStatus();
}
