-- Etapa 10: feed de posts e curtidas (MVP)
USE athletanexus;

CREATE TABLE IF NOT EXISTS posts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  autor_usuario_id BIGINT UNSIGNED NOT NULL,
  modalidade_id BIGINT UNSIGNED NULL,
  topico VARCHAR(40) NULL,
  conteudo TEXT NOT NULL,
  visibilidade ENUM('publico') NOT NULL DEFAULT 'publico',
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_posts_autor_criado (autor_usuario_id, criado_em),
  KEY idx_posts_criado (criado_em),
  KEY idx_posts_modalidade (modalidade_id),
  KEY idx_posts_topico (topico),
  CONSTRAINT fk_posts_autor FOREIGN KEY (autor_usuario_id) REFERENCES usuarios(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_posts_modalidade FOREIGN KEY (modalidade_id) REFERENCES modalidades(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS post_curtidas (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  post_id BIGINT UNSIGNED NOT NULL,
  usuario_id BIGINT UNSIGNED NOT NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_post_curtida (post_id, usuario_id),
  KEY idx_post_curtidas_usuario (usuario_id),
  CONSTRAINT fk_post_curtidas_post FOREIGN KEY (post_id) REFERENCES posts(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_post_curtidas_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;
