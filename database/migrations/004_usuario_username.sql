-- Etapa 5: adiciona nome de usuário (@) na conta
USE athletanexus;

ALTER TABLE usuarios
  ADD COLUMN username VARCHAR(30) NULL AFTER nome;

-- Preenche usernames básicos para registros existentes (se houver), evitando vazio.
UPDATE usuarios
SET username = CONCAT('user', id)
WHERE username IS NULL OR username = '';

ALTER TABLE usuarios
  MODIFY COLUMN username VARCHAR(30) NOT NULL,
  ADD UNIQUE KEY uk_usuarios_username (username);
