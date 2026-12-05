-- Etapa 5: campos adicionais no perfil do atleta
USE athletanexus;

ALTER TABLE perfis_atleta
  ADD COLUMN idade SMALLINT UNSIGNED NULL AFTER data_nascimento,
  ADD COLUMN tempo_experiencia_anos SMALLINT UNSIGNED NULL AFTER peso_kg,
  ADD COLUMN situacao_busca ENUM(
    'nao_procurando',
    'procurando_time',
    'disponivel_contratacao',
    'procurando_time_e_disponivel'
  ) NULL AFTER disponivel_para_testes;