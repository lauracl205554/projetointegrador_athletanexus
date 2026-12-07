# AthletaNexus (Web)

Projeto de TCC (Técnico em Desenvolvimento de Sistemas) — parte **Web**.

**AthletaNexus** é uma rede social voltada ao ecossistema esportivo brasileiro, conectando **atletas, treinadores, olheiros, clubes e admiradores**.

## Objetivo do produto
Profissionalizar o acesso ao esporte de base, reduzindo barreiras geográficas e burocráticas e dando visibilidade ao potencial de atletas amadores.

## Modalidades principais (fase inicial)
- Basquete
- Vôlei de Quadra
- Futebol
- Futsal
- Handebol de Quadra

## Stack (Etapa 1)
- **Frontend:** HTML + CSS + JavaScript (Vite para ambiente de desenvolvimento)
- **Backend:** Node.js + JavaScript (Express, ES Modules)
- **Banco de dados:** MySQL (scripts SQL versionados)
- **Linguagem:** JavaScript (estrito). **Sem TypeScript.**

## Estrutura do projeto
```text
AthletaNexusWeb/
  agents/        # definição dos agentes (papéis do time)
  backend/       # API (Node.js + JavaScript)
  database/      # migrations e documentação do banco
  docs/          # requisitos e decisões técnicas
  frontend/      # site (HTML/CSS/JS)
```

## Requisitos implementados na Etapa 1 (fundação)
- Estrutura modular do monorepo (`frontend/`, `backend/`, `database/`)
- API base com `GET /api/health`
- Frontend base (home) responsivo e acessível
- Schema inicial MySQL + seed das modalidades principais
- Camada de conexão/repository preparada para queries parametrizadas

## Requisitos implementados na Etapa 2 (autenticação base)
- Cadastro de usuário (`POST /api/auth/register`) com validação e senha com hash (bcrypt)
- Login (`POST /api/auth/login`) com JWT
- Rota autenticada de sessão (`GET /api/auth/me`)
- Páginas frontend de cadastro e login (`/cadastro.html`, `/login.html`) integradas à API
- Tratamento de erros padronizado (incluindo banco indisponível / e-mail duplicado)

## Requisitos implementados na Etapa 3 (RF1 - Perfil do Atleta, núcleo)
- API autenticada do atleta:
  - `GET /api/athletes/me` (obter meu perfil)
  - `PUT /api/athletes/me` (criar/atualizar meu perfil)
- Listagem de modalidades: `GET /api/modalidades`
- Perfil do atleta com campos de RF1 (núcleo): dados básicos, modalidade, posição, bio, físico, objetivo esportivo, qualificações, disponibilidade
- Dados estruturados relacionados: valências, métricas de performance, vídeos de destaque (links), histórico esportivo
- Frontend: página `perfil.html` (protegida por sessão) para editar/salvar perfil
- Migration adicional: `database/migrations/002_perfil_atleta_valencias.sql`

## Requisitos implementados na Etapa 4 (RF2 - Busca e filtros, núcleo)
- API de busca de atletas: `GET /api/athletes` com filtros (`q`, `modalidadeId`, `estado`, `cidade`, `posicao`, `valenciaTipo`, `valenciaNome`) e paginação
- API de perfil público do atleta: `GET /api/athletes/:id`
- Frontend: `buscar-atletas.html` (filtros + listagem de cards + paginação)
- Frontend: `atleta.html` (visualização pública do perfil do atleta)

## Requisitos implementados na Etapa 5 (ajustes solicitados)
- Perfil do atleta (RF1) com campos opcionais adicionais: **idade**, **peso**, **altura**, **tempo de experiência (anos)** e **situação de contratação/time** (procurando time / disponível para contratação)
- Cadastro com **nome** e **nome de usuário (@username)** (validação + unicidade)
- Regra de identidade: **@username é único**, **nome pode se repetir**
- Migrations: `003_perfil_atleta_campos_disponibilidade.sql` e `004_usuario_username.sql`

## Requisitos implementados na Etapa 6 (onboarding de preferências no cadastro)
- Cadastro em 2 passos (começa pelas preferências):
  - **Passo 1:** tópicos de interesse, modalidades preferidas, palavras-chave de interesse e palavras-chave para ocultar/filtrar
  - **Passo 2:** dados da conta (nome, @username, e-mail, tipo de perfil, senha)
- Preferências salvas no MySQL vinculadas ao usuário (migration `005_preferencias_usuario.sql`)
- Validação/sanitização de preferências no backend (limites, normalização, tópicos permitidos)
- Base pronta para personalização futura de feed e recomendações

## Requisitos implementados na Etapa 7 (bloqueio de usuários)
- Migration `006_usuario_bloqueios.sql` (tabela de bloqueios com unicidade por par e FKs)
- API autenticada de bloqueio:
  - `POST /api/users/:id/block` (bloquear)
  - `DELETE /api/users/:id/block` (desbloquear)
  - `GET /api/users/blocked` (listar meus bloqueios)
  - `GET /api/users/:id/block-status` (status de bloqueio entre usuários, com auth opcional)
- Regras de privacidade (base tipo Instagram) aplicadas na busca/perfil público de atletas para usuários autenticados:
  - perfis bloqueados (em qualquer direção) não aparecem na busca
  - acesso direto ao perfil bloqueado retorna indisponibilidade
- Frontend:
  - botão Bloquear/Desbloquear no perfil público (`atleta.html`)
  - página `bloqueios.html` para gerenciar usuários bloqueados

## Requisitos implementados na Etapa 8 (matches — núcleo)
- Migration `007_matches_interesses.sql` (interesses/matches entre recrutador e atleta, com status e unicidade por par)
- API autenticada de matches:
  - `POST /api/matches/interests` (recrutador envia interesse para atleta)
  - `GET /api/matches` (lista matches/interesses do usuário logado; visão atleta ou recrutador)
  - `POST /api/matches/:id/accept` (atleta aceita -> match)
  - `POST /api/matches/:id/reject` (atleta recusa)
  - `GET /api/matches/status?atletaUsuarioId=...` (status para UI do perfil)
- Regras de negócio:
  - apenas `treinador/olheiro/clube` enviam interesse; apenas `atleta` responde
  - bloqueio em qualquer direção impede envio/resposta e oculta listagens
  - evita duplicidade (par único); interesse recusado pode ser reenviado
- Frontend:
  - botão **Demonstrar interesse** no perfil público do atleta (para recrutadores)
  - página `matches.html` (visão do atleta: aceitar/recusar; visão do recrutador: acompanhar status)

## Requisitos implementados na Etapa 9 (RF3 oportunidades + verificação anti-golpe)
- **Verificação de conta (anti-golpe / confiança):**
  - Migration `008_usuario_verificacoes.sql` (`cpf/cnpj`, tipo de organização, status pendente/verificado/rejeitado)
  - API: `GET /api/verifications/me`, `POST /api/verifications/me`
  - Regras:
    - **Atleta / Olheiro / Treinador:** verificação opcional no perfil, mas **obrigatória para atuar procurando/contratando** (ex.: enviar interesse, publicar oportunidade)
    - **Clube formal:** CNPJ obrigatório para publicar
    - **Time amador:** CPF suficiente para publicar (CNPJ também aceito se houver)
- **RF3 Oportunidades/Seletivas (núcleo):**
  - Migration `009_oportunidades_rf3_ajustes.sql` (requisitos, público-alvo, link de contato)
  - API:
    - `GET /api/opportunities` (lista/filtros públicos)
    - `GET /api/opportunities/:id` (detalhe)
    - `POST /api/opportunities` (publicar; auth + perfil permitido + verificação obrigatória)
    - `GET /api/opportunities/mine` (minhas publicações)
    - `PATCH /api/opportunities/:id/status` (abrir/encerrar/cancelar)
- Frontend:
  - `verificacao.html` (envio/consulta de verificação)
  - `oportunidades.html` (filtros/listagem + formulário de publicação)
  - navegação atualizada (home/perfil) para Oportunidades e Verificação
  - mensagens orientando quando a verificação é obrigatória para a ação

## Requisitos implementados na Etapa 10 (Feed básico + recomendações iniciais)
- Migration `010_feed_posts.sql` (`posts` + `post_curtidas`)
- API de feed:
  - `GET /api/posts` (lista feed; auth opcional)
  - `POST /api/posts` (criar publicação; auth)
  - `POST /api/posts/:id/like` (curtir/descurtir; auth)
- Regras aplicadas:
  - bloqueio em qualquer direção oculta posts de usuários bloqueados (quando autenticado)
  - palavras-chave de “ocultar” (preferências) filtram posts no feed
  - personalização inicial por preferências (tópicos/modalidades/palavras de interesse) com score simples de relevância
- Frontend:
  - `feed.html` + `feed-page.js` (criar post, listar feed, curtir, carregar mais)
  - links de navegação para o Feed (home/perfil/busca/oportunidades)

## Requisitos implementados na Etapa 11 (Chat básico — MVP)
- Migration `011_chat_mensagens.sql` (`conversas` + `mensagens`)
- API autenticada de chat:
  - `GET /api/chat/conversations` (lista conversas do usuário)
  - `POST /api/chat/conversations/open` (abre/cria conversa por `otherUserId` ou por `matchId`)
  - `GET /api/chat/conversations/:id/messages` (lista mensagens da conversa)
  - `POST /api/chat/conversations/:id/messages` (envia mensagem)
- Regras aplicadas:
  - chat liberado para **todos os usuários autenticados** (mesmo sem match)
  - apenas participantes da conversa podem ler/enviar
  - bloqueio em qualquer direção impede abertura/leitura/envio
  - mensagens marcadas como lidas ao abrir conversa
- Frontend:
  - `mensagens.html` + `mensagens-page.js` (lista de conversas + chat simples com atualização/polling)
  - botão **Enviar mensagem** no perfil público do atleta
  - botão **Abrir chat** nos matches (`matches.html`) e atalho por match mantido

## Requisitos implementados na Etapa 12 (Comentários no feed — MVP)
- Migration `012_post_comentarios.sql` (`post_comentarios`)
- API de comentários:
  - `GET /api/posts/:id/comments` (lista comentários; auth opcional)
  - `POST /api/posts/:id/comments` (cria comentário; auth)
- Regras aplicadas:
  - bloqueio em qualquer direção impede interação/comentário e oculta comentários de usuários bloqueados (quando autenticado)
  - validação de comentário (1 a 500 caracteres)
  - contador de comentários no feed (`comentariosCount`)
- Frontend:
  - feed com expandir/recolher comentários por post
  - criação de comentário no feed
  - botão de mensagem no feed para abrir chat com o autor do post (chat liberado para todos, respeitando bloqueio)

## Requisitos implementados na Etapa 13 (Notificações básicas — MVP)
- Migration `013_notificacoes.sql` (`notificacoes`)
- API autenticada de notificações:
  - `GET /api/notifications` (lista notificações + contagem de não lidas)
  - `GET /api/notifications/unread-count` (contador para badge)
  - `POST /api/notifications/:id/read` (marca uma como lida)
  - `POST /api/notifications/read-all` (marca todas como lidas)
- Gatilhos implementados (MVP):
  - nova mensagem no chat -> notificação para o destinatário
  - novo comentário em post -> notificação para o autor do post
- Frontend:
  - página `notificacoes.html` (listar, abrir, marcar como lida / marcar todas)
  - badge de não lidas no menu (polling periódico)
  - ao abrir mensagens da conversa, notificações de mensagem daquela conversa são marcadas como lidas (best effort)

## Como rodar localmente

### 1) Pré-requisitos
- Node.js 20+ (recomendado)
- npm
- MySQL 8+ (opcional para subir a API nesta etapa; obrigatório para evoluções com banco)

### 2) Backend (API)
```bash
cd backend
npm install
copy .env.example .env
npm run dev
```

A API sobe por padrão em: `http://localhost:3000`

Teste do health check:
- `GET http://localhost:3000/api/health`

### 3) Frontend (site)
Em outro terminal:
```bash
cd frontend
npm install
npm run dev
```

O frontend sobe por padrão em: `http://localhost:5173`

### 4) Banco de dados (MySQL)
Aplicar as migrations na ordem:
```bash
mysql -u root -p < database/migrations/001_init.sql
mysql -u root -p < database/migrations/002_perfil_atleta_valencias.sql
mysql -u root -p < database/migrations/003_perfil_atleta_campos_disponibilidade.sql
mysql -u root -p < database/migrations/004_usuario_username.sql
mysql -u root -p < database/migrations/005_preferencias_usuario.sql
mysql -u root -p < database/migrations/006_usuario_bloqueios.sql
mysql -u root -p < database/migrations/007_matches_interesses.sql
mysql -u root -p < database/migrations/008_usuario_verificacoes.sql
mysql -u root -p < database/migrations/009_oportunidades_rf3_ajustes.sql
mysql -u root -p < database/migrations/010_feed_posts.sql
mysql -u root -p < database/migrations/011_chat_mensagens.sql
mysql -u root -p < database/migrations/012_post_comentarios.sql
mysql -u root -p < database/migrations/013_notificacoes.sql
```

Mais detalhes em `database/README.md`.

## Documentação
- `docs/requisitos.md` — requisitos do projeto (RF/RNF/escopo)
- `docs/decisoes.md` — decisões técnicas (ADR)
- `agents/` — agentes responsáveis por arquitetura, frontend, backend, banco, domínio e usabilidade

## Observações importantes
- Não há segredos hardcoded; use `.env` (baseado em `.env.example`).
- O health check da API não depende do banco para facilitar o setup inicial.
- Para cadastro/login funcionar, o MySQL deve estar rodando e as migrations aplicadas (mínimo `001` a `013` para recursos atuais).
- A verificação (CPF/CNPJ) é uma camada anti-golpe do MVP (validação de formato + status pendente). A confirmação oficial do documento pode ser evoluída em etapa futura.
- As notificações atuais são básicas (polling/atualização em tela), sem WebSocket/push em tempo real.
- Próximas etapas (mediante aprovação): tempo real no chat/notificações (WebSocket), recomendações mais avançadas e moderação/report.