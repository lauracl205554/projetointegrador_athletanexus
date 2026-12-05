export function getHealthStatus() {
  return {
    status: 'ok',
    service: 'athletanexus-api',
    timestamp: new Date().toISOString()
  };
}
