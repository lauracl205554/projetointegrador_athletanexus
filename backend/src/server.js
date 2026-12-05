import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();

app.listen(env.port, () => {
  console.log(`[athletanexus-api] rodando em http://localhost:${env.port} (${env.nodeEnv})`);
});
