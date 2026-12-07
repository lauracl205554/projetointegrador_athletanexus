-- Etapa 11: chat básico pós-match (MVP)
USE athletanexus;

CREATE TABLE IF NOT EXISTS conversas (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_a_id BIGINT UNSIGNED NOT NULL,
  usuario_b_id BIGINT UNSIGNED NOT NULL,
  match_interesse_id BIGINT UNSIGNED NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  ultima_mensagem_em DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_conversa_par (usuario_a_id, usuario_b_id),
  KEY idx_conversa_usuario_a (usuario_a_id, ultima_mensagem_em),
  KEY idx_conversa_usuario_b (usuario_b_id, ultima_mensagem_em),
  KEY idx_conversa_match (match_interesse_id),
  CONSTRAINT fk_conversa_usuario_a FOREIGN KEY (usuario_a_id) REFERENCES usuarios(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_conversa_usuario_b FOREIGN KEY (usuario_b_id) REFERENCES usuarios(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_conversa_match FOREIGN KEY (match_interesse_id) REFERENCES matches_interesses(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS mensagens (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  conversa_id BIGINT UNSIGNED NOT NULL,
  remetente_usuario_id BIGINT UNSIGNED NOT NULL,
  conteudo TEXT NOT NULL,
  lida_em DATETIME NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_mensagens_conversa_criado (conversa_id, criado_em),
  KEY idx_mensagens_remetente (remetente_usuario_id),
  CONSTRAINT fk_mensagem_conversa FOREIGN KEY (conversa_id) REFERENCES conversas(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_mensagem_remetente FOREIGN KEY (remetente_usuario_id) REFERENCES usuarios(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;
