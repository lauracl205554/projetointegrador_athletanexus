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
Aplicar a migration inicial:
```bash
mysql -u root -p < database/migrations/001_init.sql
```

Mais detalhes em `database/README.md`.

## Documentação
- `docs/requisitos.md` — requisitos do projeto (RF/RNF/escopo)
- `docs/decisoes.md` — decisões técnicas (ADR)
- `agents/` — agentes responsáveis por arquitetura, frontend, backend, banco, domínio e usabilidade

## Observações importantes
- Não há segredos hardcoded; use `.env` (baseado em `.env.example`).
- O health check da API não depende do banco para facilitar o setup inicial.
- Para cadastro/login funcionar, o MySQL deve estar rodando e a migration `database/migrations/001_init.sql` aplicada.
- Próximas etapas (mediante aprovação): RF1 (perfil atleta completo), RF2 (busca/filtros), RF3 (oportunidades), chat, recomendações e feed.