-- Etapa 6: Preferências de conteúdo (onboarding de cadastro)
USE athletanexus;

CREATE TABLE IF NOT EXISTS usuario_preferencias (
  usuario_id BIGINT UNSIGNED NOT NULL,
  onboarding_concluido TINYINT(1) NOT NULL DEFAULT 1,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (usuario_id),
  CONSTRAINT fk_usuario_preferencias_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS usuario_topicos (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id BIGINT UNSIGNED NOT NULL,
  topico VARCHAR(60) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_usuario_topico (usuario_id, topico),
  KEY idx_usuario_topicos_usuario (usuario_id),
  CONSTRAINT fk_usuario_topicos_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS usuario_palavras_chave (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id BIGINT UNSIGNED NOT NULL,
  tipo ENUM('interesse', 'ocultar') NOT NULL,
  palavra VARCHAR(60) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_usuario_palavra_tipo (usuario_id, tipo, palavra),
  KEY idx_usuario_palavras_usuario_tipo (usuario_id, tipo),
  CONSTRAINT fk_usuario_palavras_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS usuario_modalidades_preferidas (
  usuario_id BIGINT UNSIGNED NOT NULL,
  modalidade_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (usuario_id, modalidade_id),
  KEY idx_usuario_modalidades_modalidade (modalidade_id),
  CONSTRAINT fk_usuario_modalidades_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_usuario_modalidades_modalidade
    FOREIGN KEY (modalidade_id) REFERENCES modalidades(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;
