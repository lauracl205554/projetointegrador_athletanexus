-- AthletaNexus - Schema inicial (MySQL)
-- Etapa 1: base para RF1 (perfil atleta), RF2 (busca) e RF3 (oportunidades)

CREATE DATABASE IF NOT EXISTS athletanexus
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE athletanexus;

CREATE TABLE IF NOT EXISTS usuarios (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  senha_hash VARCHAR(255) NOT NULL,
  tipo_perfil ENUM('atleta', 'treinador', 'olheiro', 'clube', 'admirador') NOT NULL,
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_usuarios_email (email),
  KEY idx_usuarios_tipo_perfil (tipo_perfil)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS modalidades (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome VARCHAR(80) NOT NULL,
  slug VARCHAR(80) NOT NULL,
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_modalidades_nome (nome),
  UNIQUE KEY uk_modalidades_slug (slug)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS perfis_atleta (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id BIGINT UNSIGNED NOT NULL,
  modalidade_id BIGINT UNSIGNED NULL,
  data_nascimento DATE NULL,
  cidade VARCHAR(100) NULL,
  estado CHAR(2) NULL,
  bio TEXT NULL,
  posicao_principal VARCHAR(80) NULL,
  pe_dominante ENUM('direito', 'esquerdo', 'ambos') NULL,
  altura_cm SMALLINT UNSIGNED NULL,
  peso_kg DECIMAL(5,2) NULL,
  objetivo_esportivo TEXT NULL,
  disponivel_para_testes TINYINT(1) NOT NULL DEFAULT 1,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_perfis_atleta_usuario (usuario_id),
  KEY idx_perfis_atleta_modalidade (modalidade_id),
  KEY idx_perfis_atleta_estado_cidade (estado, cidade),
  CONSTRAINT fk_perfis_atleta_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_perfis_atleta_modalidade
    FOREIGN KEY (modalidade_id) REFERENCES modalidades(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS atleta_historico_esportivo (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  atleta_id BIGINT UNSIGNED NOT NULL,
  organizacao VARCHAR(140) NOT NULL,
  modalidade_id BIGINT UNSIGNED NULL,
  categoria VARCHAR(60) NULL,
  posicao VARCHAR(80) NULL,
  inicio_em DATE NULL,
  fim_em DATE NULL,
  descricao TEXT NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_hist_atleta (atleta_id),
  KEY idx_hist_modalidade (modalidade_id),
  CONSTRAINT fk_hist_atleta
    FOREIGN KEY (atleta_id) REFERENCES perfis_atleta(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_hist_modalidade
    FOREIGN KEY (modalidade_id) REFERENCES modalidades(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS atleta_videos (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  atleta_id BIGINT UNSIGNED NOT NULL,
  titulo VARCHAR(120) NOT NULL,
  url VARCHAR(500) NOT NULL,
  plataforma VARCHAR(40) NULL,
  tipo ENUM('destaque', 'jogo', 'treino', 'outro') NOT NULL DEFAULT 'destaque',
  publicado_em DATE NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_videos_atleta (atleta_id),
  CONSTRAINT fk_videos_atleta
    FOREIGN KEY (atleta_id) REFERENCES perfis_atleta(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS atleta_metricas (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  atleta_id BIGINT UNSIGNED NOT NULL,
  nome_metrica VARCHAR(80) NOT NULL,
  valor DECIMAL(10,2) NOT NULL,
  unidade VARCHAR(20) NOT NULL,
  data_referencia DATE NULL,
  observacao VARCHAR(255) NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_metricas_atleta (atleta_id),
  KEY idx_metricas_nome (nome_metrica),
  CONSTRAINT fk_metricas_atleta
    FOREIGN KEY (atleta_id) REFERENCES perfis_atleta(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS oportunidades (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  clube_usuario_id BIGINT UNSIGNED NULL,
  modalidade_id BIGINT UNSIGNED NULL,
  titulo VARCHAR(160) NOT NULL,
  descricao TEXT NOT NULL,
  tipo ENUM('seletiva', 'peneira', 'vaga', 'competicao', 'outro') NOT NULL DEFAULT 'seletiva',
  cidade VARCHAR(100) NULL,
  estado CHAR(2) NULL,
  data_inicio DATE NULL,
  data_fim DATE NULL,
  status ENUM('aberta', 'encerrada', 'cancelada') NOT NULL DEFAULT 'aberta',
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_oportunidades_modalidade (modalidade_id),
  KEY idx_oportunidades_status (status),
  KEY idx_oportunidades_local (estado, cidade),
  KEY idx_oportunidades_data_inicio (data_inicio),
  CONSTRAINT fk_oportunidades_clube
    FOREIGN KEY (clube_usuario_id) REFERENCES usuarios(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_oportunidades_modalidade
    FOREIGN KEY (modalidade_id) REFERENCES modalidades(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Seed das modalidades principais (fase inicial)
INSERT INTO modalidades (nome, slug) VALUES
  ('Basquete', 'basquete'),
  ('Vôlei de Quadra', 'volei-de-quadra'),
  ('Futebol', 'futebol'),
  ('Futsal', 'futsal'),
  ('Handebol de Quadra', 'handebol-de-quadra')
ON DUPLICATE KEY UPDATE nome = VALUES(nome);
