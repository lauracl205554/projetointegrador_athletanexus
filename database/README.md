# Banco de Dados (MySQL) — AthletaNexus

## Objetivo
Esta pasta contém os scripts SQL versionados do projeto (migrations e seeds).

## Pré-requisitos
- MySQL 8+ instalado e em execução

## Como aplicar as migrations
1. Abra um terminal no diretório do projeto.
2. Execute os scripts no MySQL (na ordem):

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

No Windows (PowerShell), se o comando `mysql` não estiver no PATH, use o caminho completo da instalação do MySQL.

## O que a migration 001 cria
- Banco `athletanexus`
- Tabelas base:
  - `usuarios`
  - `modalidades`
  - `perfis_atleta`
  - `atleta_historico_esportivo`
  - `atleta_videos`
  - `atleta_metricas`
  - `oportunidades`
- Seed das modalidades principais:
  - Basquete
  - Vôlei de Quadra
  - Futebol
  - Futsal
  - Handebol de Quadra

## O que a migration 006 cria
- Tabela `usuario_bloqueios` para bloquear usuários (regra tipo Instagram, base)
  - par único (`bloqueador_id`, `bloqueado_id`) para evitar duplicidade
  - índices por bloqueador/bloqueado para consultas
  - FKs com `ON DELETE CASCADE` vinculadas a `usuarios`

## O que a migration 007 cria
- Tabela `matches_interesses` para interesses/matches entre recrutadores e atletas
  - recrutador envia interesse para atleta (`pendente`)
  - atleta pode aceitar (`aceito` = match) ou recusar (`recusado`)
  - par único (`recrutador_usuario_id`, `atleta_usuario_id`) para evitar duplicidade
  - índices para listagem por atleta/recrutador e status
  - FKs com `ON DELETE CASCADE` vinculadas a `usuarios`

## O que a migration 008 cria
- Tabela `usuario_verificacoes` (anti-golpe / confiança)
  - documento (`cpf`/`cnpj`), tipo de organização (`pessoa_fisica`, `clube_formal`, `time_amador`)
  - status (`nao_enviado`, `pendente`, `verificado`, `rejeitado`)
  - vínculo 1:1 com `usuarios`

## O que a migration 009 ajusta
- Ajustes na tabela `oportunidades` para RF3:
  - `requisitos`, `publico_alvo`, `link_contato`
- Observação: `clube_usuario_id` é usado como autor da oportunidade (clube/treinador/olheiro) no backend.

## O que a migration 010 cria
- `posts` (feed social): autor, conteúdo, tópico, modalidade, timestamps
- `post_curtidas` (curtidas): relação usuário-post com unicidade por par

## O que a migration 011 cria
- `conversas` (chat 1:1 entre dois usuários, com vínculo opcional ao match)
- `mensagens` (mensagens da conversa, com remetente e timestamp)

## O que a migration 012 cria
- `post_comentarios` (comentários de publicações do feed, com autor e timestamp)

## O que a migration 013 cria
- `notificacoes` (notificações básicas por usuário para eventos como novas mensagens e comentários)

## Convenções
- Nomes em `snake_case`
- Chaves primárias e estrangeiras explícitas
- Índices em campos de busca/filtro
- Scripts idempotentes quando possível (`IF NOT EXISTS` / `ON DUPLICATE KEY UPDATE`)