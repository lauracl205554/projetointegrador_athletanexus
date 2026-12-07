-- Etapa 12: comentários em posts do feed
USE athletanexus;

CREATE TABLE IF NOT EXISTS post_comentarios (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  post_id BIGINT UNSIGNED NOT NULL,
  autor_usuario_id BIGINT UNSIGNED NOT NULL,
  conteudo TEXT NOT NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_post_comentarios_post_criado (post_id, criado_em),
  KEY idx_post_comentarios_autor (autor_usuario_id),
  CONSTRAINT fk_post_comentarios_post FOREIGN KEY (post_id) REFERENCES posts(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_post_comentarios_autor FOREIGN KEY (autor_usuario_id) REFERENCES usuarios(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;
