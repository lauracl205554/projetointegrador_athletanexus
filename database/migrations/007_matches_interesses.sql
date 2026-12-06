-- Etapa 8: interesses e matches entre recrutadores e atletas
USE athletanexus;

CREATE TABLE IF NOT EXISTS matches_interesses (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  recrutador_usuario_id BIGINT UNSIGNED NOT NULL,
  atleta_usuario_id BIGINT UNSIGNED NOT NULL,
  status ENUM('pendente', 'aceito', 'recusado') NOT NULL DEFAULT 'pendente',
  mensagem VARCHAR(300) NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  respondido_em DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_match_recrutador_atleta (recrutador_usuario_id, atleta_usuario_id),
  KEY idx_match_atleta_status (atleta_usuario_id, status, criado_em),
  KEY idx_match_recrutador_status (recrutador_usuario_id, status, criado_em),
  CONSTRAINT fk_match_recrutador FOREIGN KEY (recrutador_usuario_id) REFERENCES usuarios(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_match_atleta FOREIGN KEY (atleta_usuario_id) REFERENCES usuarios(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;
