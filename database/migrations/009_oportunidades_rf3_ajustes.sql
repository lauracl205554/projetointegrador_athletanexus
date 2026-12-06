-- Etapa 9: ajustes para RF3 (oportunidades/seletivas)
USE athletanexus;

ALTER TABLE oportunidades
  ADD COLUMN requisitos TEXT NULL AFTER descricao,
  ADD COLUMN link_contato VARCHAR(500) NULL AFTER data_fim,
  ADD COLUMN publico_alvo VARCHAR(120) NULL AFTER tipo;

-- Observacao:
-- O campo clube_usuario_id e usado como autor_usuario_id (clube/treinador/olheiro) no backend.
