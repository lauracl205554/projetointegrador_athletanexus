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

## Convenções
- Nomes em `snake_case`
- Chaves primárias e estrangeiras explícitas
- Índices em campos de busca/filtro
- Scripts idempotentes quando possível (`IF NOT EXISTS` / `ON DUPLICATE KEY UPDATE`)