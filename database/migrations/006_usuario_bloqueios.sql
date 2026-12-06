-- Etapa 7: bloqueio de usuarios (tipo Instagram)
USE athletanexus;

CREATE TABLE IF NOT EXISTS usuario_bloqueios (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  bloqueador_id BIGINT UNSIGNED NOT NULL,
  bloqueado_id BIGINT UNSIGNED NOT NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_bloqueio_par (bloqueador_id, bloqueado_id),
  KEY idx_bloqueios_bloqueador (bloqueador_id),
  KEY idx_bloqueios_bloqueado (bloqueado_id),
  CONSTRAINT fk_bloqueios_bloqueador FOREIGN KEY (bloqueador_id) REFERENCES usuarios(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_bloqueios_bloqueado FOREIGN KEY (bloqueado_id) REFERENCES usuarios(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;
