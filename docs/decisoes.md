# Decisões Técnicas (ADR simples) — AthletaNexus Web

## ADR-001 — Stack e escopo inicial
- **Data:** 2026-12-04
- **Status:** Proposta (aguardando aprovação do usuário)
- **Contexto:** Projeto de TCC (técnico em DS). Parte web do AthletaNexus, rede social para ecossistema esportivo brasileiro.
- **Decisão proposta:**
  - Linguagem: **JavaScript (estrito)** no desenvolvimento da aplicação. **Sem TypeScript.**
  - Arquitetura: separação em `frontend/`, `backend/`, `database/` (monorepo simples).
  - Backend: Node.js + JavaScript + API REST (Express) com camadas routes/controllers/services/repositories.
  - Banco: **MySQL** com migrations SQL versionadas e queries parametrizadas.
  - Frontend: HTML semântico + CSS modular (variáveis, BEM/camadas) + JavaScript para comportamento.
  - Qualidade: modularização, validação de entrada, tratamento de erros padronizado, configuração por `.env`.
- **Consequências:** estrutura clara para trabalho em equipe/agentes, manutenção facilitada, escopo controlado para MVP de TCC.

## ADR-002 — Modalidades principais da fase inicial
- **Data:** 2026-12-04
- **Status:** Aprovada pelo usuário (informação de escopo)
- **Decisão:** modalidades principais iniciais serão **Basquete, Vôlei de Quadra, Futebol, Futsal e Handebol de Quadra**.
- **Consequências:** o modelo de dados e os filtros devem tratar modalidade como entidade/campo estruturado; arquitetura deve permitir inclusão de novas modalidades sem refatoração estrutural.

## ADR-003 — Funcionalidades de rede social (visão ampliada)
- **Data:** 2026-12-04
- **Status:** Registrada (informada pelo usuário; priorização por etapas)
- **Decisão:** além de RF1-RF3, o produto deve prever: cadastro de treinadores/clubes/fãs, chat, recomendações de perfis e feed com postagens e interações.
- **Consequências:** essas features entram no backlog e serão implementadas por etapas pequenas (MVP primeiro), mantendo modularidade e modelo de dados expansível.

## ADR-004 — Implementação do RF1 (Etapa 3)
- **Data:** 2026-12-04
- **Status:** Implementada (base)
- **Decisão:** implementar RF1 em etapas, começando pelo **núcleo do perfil do atleta** com dados estruturados (modalidade, posição, valências, métricas, vídeos por link e histórico) e API autenticada (`/api/athletes/me`).
- **Consequências:** viabiliza evolução para RF2 (busca/filtros por valências e modalidade) sem refatoração de modelo; mídias ficam como links no MVP.

## ADR-005 — Implementação do RF2 (Etapa 4)
- **Data:** 2026-12-04
- **Status:** Implementada (base)
- **Decisão:** implementar busca pública de atletas com filtros por modalidade/localização/posição/valências e página de perfil público somente leitura.
- **Consequências:** recrutadores conseguem descobrir atletas (núcleo do RF2). Próximos incrementos: comparação/shortlist, permissões por tipo de perfil e ordenação avançada.

## ADR-006 — Backlog adicional (preferências, bloqueio, matches)
- **Data:** 2026-12-04
- **Status:** Registrada (solicitada pelo usuário)
- **Decisão:** incluir no backlog: onboarding de preferências de conteúdo no cadastro, bloqueio de usuários e aba de matches para atletas e olheiros.
- **Consequências:** exige modelagem de preferências/tópicos, tabela de bloqueios e lógica de match; será priorizado em etapas pequenas para não comprometer o MVP.

## ADR-007 — Ajustes de perfil e identidade da conta (Etapa 5)
- **Data:** 2026-12-05
- **Status:** Implementada
- **Decisão:** adicionar campos opcionais no perfil do atleta (idade, tempo de experiência, situação de busca/contratação) e incluir `username` (@) no cadastro de usuário.
- **Consequências:** melhora identificação na rede social e qualidade dos dados para recrutamento; requer migrations 003 e 004.

## ADR-008 — Onboarding de preferências no cadastro (Etapa 6)
- **Data:** 2026-12-05
- **Status:** Implementada (base)
- **Decisão:** iniciar o cadastro pelo passo de preferências de conteúdo (tópicos, modalidades preferidas, palavras-chave de interesse e de ocultação), seguido pelo passo de dados da conta (nome, @username único, e-mail, tipo de perfil, senha).
- **Consequências:** coleta dados para personalização de feed/recomendações; preferências ficam vinculadas ao usuário no banco. Nome pode se repetir; @username é único. Requer migration 005.

## ADR-009 — Bloqueio de usuários (Etapa 7)
- **Data:** 2026-12-05
- **Status:** Implementada (base)
- **Decisão:** implementar bloqueio no estilo Instagram com tabela `usuario_bloqueios` (par único bloqueador/bloqueado), APIs autenticadas para bloquear/desbloquear/listar e aplicação imediata da regra de privacidade na descoberta/perfil público de atletas para usuários autenticados.
- **Consequências:** perfis bloqueados em qualquer direção deixam de aparecer na busca e ficam indisponíveis no acesso direto (quando autenticado). A regra deve ser reutilizada nas próximas features (chat, feed, matches, recomendações). Requer migration 006.

## ADR-010 — Matches por interesse (Etapa 8)
- **Data:** 2026-12-05
- **Status:** Implementada (base)
- **Decisão:** implementar matches como fluxo de interesse (recrutador envia, atleta aceita/recusa) na tabela `matches_interesses`, com APIs autenticadas e UI de acompanhamento.
- **Consequências:** cria conexão inicial entre oferta e talento sem chat obrigatório; bloqueio impede interação; próximo passo natural é abrir conversa/chat após match aceito e integrar com oportunidades. Requer migration 007.

## ADR-011 — Verificação anti-golpe e RF3 oportunidades (Etapa 9)
- **Data:** 2026-12-05
- **Status:** Implementada (base MVP)
- **Decisão:** adicionar verificação de identidade/organização (CPF/CNPJ) com status (`pendente/verificado/rejeitado`) e aplicar como **obrigatória para ações de recrutamento/publicação**, mantendo **opcional no perfil** para atletas/olheiros/treinadores. Clubes formais publicam com CNPJ; times amadores com CPF.
- **Consequências:** reduz risco de golpes e aumenta confiança; no MVP a validação é de formato/consistência + fluxo de submissão (sem integração governamental). RF3 (oportunidades) passa a ter publicação/listagem com autor e filtros. Requer migrations 008 e 009.

## ADR-012 - Feed basico com personalizacao inicial (Etapa 10)
- **Data:** 2026-12-05
- **Status:** Implementada (base MVP)
- **Decisao:** criar feed de posts (`posts`/`post_curtidas`) com API autenticada para publicar/curtir e listagem com auth opcional. A personalizacao inicial usa preferencias do cadastro (topicos, modalidades e palavras de interesse) e respeita bloqueios e palavras ocultas.
- **Consequencias:** entrega valor social inicial sem complexidade de recomendacao avancada; base pronta para comentarios, ranking mais sofisticado e notificacoes. Requer migration 010.

## ADR-013 - Chat basico (Etapa 11, ajustado)
- **Data:** 2026-12-05
- **Status:** Implementada (base MVP) e ajustada
- **Decisao:** implementar chat 1:1 (`conversas`/`mensagens`) com APIs autenticadas e UI simples de mensagens (polling). Inicialmente pensado como pos-match, mas ajustado por solicitacao do usuario para ficar liberado a todos os usuarios autenticados (mesmo sem match), mantendo bloqueio e controle de participante.
- **Consequencias:** amplia comunicacao na plataforma sem depender de match; bloqueio continua sendo barreira de seguranca. Proximo passo: tempo real (WebSocket), notificacoes e anexos. Requer migration 011.

## ADR-014 - Comentarios no feed (Etapa 12)
- **Data:** 2026-12-05
- **Status:** Implementada (base MVP)
- **Decisao:** adicionar comentarios em posts (`post_comentarios`) com listagem/criacao via API e UI no feed (expandir/comentar), respeitando bloqueios e exibindo contador de comentarios.
- **Consequencias:** aumenta interacao social no MVP. Proximos passos: notificacoes, moderacao/report e respostas encadeadas. Requer migration 012.

## ADR-015 - Notificacoes basicas (Etapa 13)
- **Data:** 2026-12-05
- **Status:** Implementada (base MVP)
- **Decisao:** criar tabela `notificacoes` e APIs autenticadas para listar/contar/marcar como lidas; gerar notificacoes em eventos de nova mensagem no chat e novo comentario em post (best effort para nao quebrar o fluxo principal). No frontend, adicionar pagina de notificacoes e badge de nao lidas com polling.
- **Consequencias:** melhora feedback de atividade sem exigir tempo real. Proximos passos: WebSocket/push, notificacoes para matches/oportunidades e preferencias de notificacao. Requer migration 013.
