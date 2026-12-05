# Requisitos do Projeto — AthletaNexus (Web)

## 1. Introdução
Este documento define os requisitos do projeto **AthletaNexus** para alinhar prazos, recursos e o entendimento das necessidades de profissionalizar o ecossistema do esporte de base. O projeto visa eliminar barreiras geográficas e burocráticas para atletas amadores.

## 2. Escopo
- Considera-se escopo apenas os requisitos listados neste documento. Outras necessidades devem ser tratadas como nova solicitação.
- Prazo alvo do projeto: **até o final de outubro de 2027**.
- O AthletaNexus é uma plataforma que utiliza valências físicas, técnicas e objetivos esportivos para criar conexões precisas entre atletas e treinadores.
- Por meio de perfis dinâmicos com vídeos e dados de performance, o sistema busca transformar potencial invisível em realidade profissional, dando voz a atletas que não possuem empresários.

## 3. Perfis de usuário (ecossistema)
- **Atleta** (perfil principal)
- **Treinador**
- **Olheiro/Scout**
- **Clube**
- **Fã de esporte / Admirador** (acompanha e interage)

## 4. Funcionalidades adicionais (visão de produto informada pelo usuário)
- Cadastro de atletas, treinadores, clubes e fãs de esporte.
- **Preferências de conteúdo no início do cadastro (onboarding):** filtrar palavras-chave e gerenciar tópicos de interesse (ex.: conteúdo educativo, treinos, jogadas, atletas famosos, assuntos atuais, modalidades de preferência, acessibilidade no esporte, saúde, jogos/partidas, bastidores, nutrição, preparação física, peneiras/seletivas).
- **Chat** entre perfis (mensagens diretas).
- **Recomendações de perfis** (sugestões de conexão/seguimento com base em modalidade, valências, localização, objetivos e preferências).
- **Feed** com postagens e interações (curtir, comentar, compartilhar etc.), com conteúdo influenciado por preferências.
- Conexões/seguimento entre perfis.
- **Bloqueio de usuários** (ex.: bloquear/desbloquear perfil, impedir interação/contato, semelhante ao padrão de redes sociais).
- **Matches para atletas e olheiros** (aba/área dedicada para correspondências de interesse/compatibilidade).
- Central de oportunidades (RF3) integrada ao ecossistema.

## 5. Requisitos Funcionais

### 5.1 RF1 — Gestão de Perfil do Atleta
- Gerenciar dados do atleta: dados pessoais, histórico esportivo, posições e qualificações.
- Permitir upload de vídeos de destaque e inserção de dados de performance.
- Permitir que o atleta atualize seus objetivos esportivos para conexões mais precisas.

### 5.2 RF2 — Busca e Filtro para Recrutadores
- Permitir que treinadores e olheiros identifiquem atletas com agilidade e assertividade.
- Filtrar atletas por valências técnicas e físicas.
- Permitir análise de múltiplos perfis auditáveis para otimizar o tempo de viagem dos recrutadores.

### 5.3 RF3 — Centralização de Oportunidades
- Atuar como ponte estratégica para acesso a competições.
- Centralizar informações sobre seletivas e oportunidades de mercado.

## 6. Requisitos Não Funcionais

### 6.1 Usabilidade e Arquitetura
#### 6.1.1 RNF1 — Interface e Tecnologia
- Aplicação desenvolvida para **Web**, utilizando tecnologias modernas de front-end e back-end.
- Garantir **acessibilidade** e **responsividade**.
- Arquitetura deve suportar expansão futura para diversas modalidades esportivas, iniciando pelas modalidades principais: **Basquete, Vôlei de Quadra, Futebol, Futsal e Handebol de Quadra**.

## 7. Observações Gerais
- Assume-se que as informações fornecidas pelos usuários serão verídicas.
- Assume-se que haverá interesse do mercado em migrar para uma plataforma digital.

## 8. Diretrizes de implementação (derivadas)
- **Linguagem:** JavaScript (estrito) no frontend e backend. Sem TypeScript.
- **Banco:** MySQL.
- **Modularização:** camadas e módulos por domínio para facilitar manutenção.
- **Modalidades principais (fase inicial):** Basquete, Vôlei de Quadra, Futebol, Futsal e Handebol de Quadra (modelagem expansível para novas modalidades).
- **MVP sugerido (base para TCC):** cadastro/autenticação, perfil do atleta (RF1 núcleo), busca/filtros básicos (RF2 núcleo), listagem de oportunidades (RF3 núcleo).
- **Mídia (vídeos):** tratar inicialmente como links/URLs (YouTube etc.) no MVP; upload de arquivo pode ser fase posterior, conforme escopo aprovado.
- **Perfis auditáveis:** dados estruturados, histórico de atualização e campos rastreáveis (a detalhar em etapa de modelagem).