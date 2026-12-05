-- AthletaNexus - Etapa 3 (RF1): qualificações e valências estruturadas
USE athletanexus;

ALTER TABLE perfis_atleta
  ADD COLUMN qualificacoes TEXT NULL AFTER objetivo_esportivo;

CREATE TABLE IF NOT EXISTS atleta_valencias (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  atleta_id BIGINT UNSIGNED NOT NULL,
  tipo ENUM('tecnica', 'fisica', 'mental', 'comportamental', 'tatica') NOT NULL DEFAULT 'tecnica',
  nome VARCHAR(80) NOT NULL,
  nivel ENUM('iniciante', 'intermediario', 'avancado') NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_valencias_atleta (atleta_id),
  KEY idx_valencias_tipo_nome (tipo, nome),
  CONSTRAINT fk_valencias_atleta
    FOREIGN KEY (atleta_id) REFERENCES perfis_atleta(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;