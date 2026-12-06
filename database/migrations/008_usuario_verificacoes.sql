-- Etapa 9: verificacao de identidade/organizacao (anti-golpe)
USE athletanexus;

CREATE TABLE IF NOT EXISTS usuario_verificacoes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id BIGINT UNSIGNED NOT NULL,
  tipo_documento ENUM('cpf', 'cnpj') NULL,
  documento_numero VARCHAR(20) NULL,
  tipo_organizacao ENUM('pessoa_fisica', 'clube_formal', 'time_amador') NULL,
  nome_legal VARCHAR(160) NULL,
  status ENUM('nao_enviado', 'pendente', 'verificado', 'rejeitado') NOT NULL DEFAULT 'nao_enviado',
  observacao VARCHAR(255) NULL,
  enviado_em DATETIME NULL,
  verificado_em DATETIME NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_usuario_verificacao (usuario_id),
  KEY idx_verificacao_status (status),
  KEY idx_verificacao_documento (tipo_documento, documento_numero),
  CONSTRAINT fk_usuario_verificacao_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;
