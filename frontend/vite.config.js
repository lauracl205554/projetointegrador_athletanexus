import { defineConfig } from 'vite';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  server: {
    port: 5173
  },
  preview: {
    port: 4173
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        login: resolve(__dirname, 'login.html'),
        cadastro: resolve(__dirname, 'cadastro.html'),
        perfil: resolve(__dirname, 'perfil.html'),
        buscarAtletas: resolve(__dirname, 'buscar-atletas.html'),
        atleta: resolve(__dirname, 'atleta.html'),
        bloqueios: resolve(__dirname, 'bloqueios.html'),
        matches: resolve(__dirname, 'matches.html'),
        verificacao: resolve(__dirname, 'verificacao.html'),
        oportunidades: resolve(__dirname, 'oportunidades.html'),
        feed: resolve(__dirname, 'feed.html'),
        mensagens: resolve(__dirname, 'mensagens.html'),
        notificacoes: resolve(__dirname, 'notificacoes.html')
      }
    }
  }
});
