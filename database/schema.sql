-- FlowStock: estrutura do banco (PostgreSQL)
-- Como usar no pgAdmin: crie o banco "flowstock", abra o Query Tool,
-- cole este arquivo e execute (F5). Depois rode o seed.sql
-- (e, se quiser mais dados para a apresentação, o seed-demo.sql).
-- Rodar de novo apaga e recria as tabelas (útil para voltar ao estado inicial).

-- pgcrypto vem junto com o PostgreSQL; usamos para guardar a senha com hash
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DROP TABLE IF EXISTS dispatches;
DROP TABLE IF EXISTS materials;
DROP TABLE IF EXISTS vehicles;
DROP TABLE IF EXISTS users;

-- Materiais aguardando ou já expedidos
CREATE TABLE materials (
  id           VARCHAR(20)   PRIMARY KEY,
  name         VARCHAR(100)  NOT NULL,
  arrival_date DATE          NOT NULL,
  urgency      VARCHAR(10)   NOT NULL
               CHECK (urgency IN ('baixa', 'media', 'alta', 'urgente')),
  weight       NUMERIC(10,2) NOT NULL CHECK (weight > 0),  -- kg
  volume       NUMERIC(10,3) NOT NULL CHECK (volume > 0),  -- m³
  status       VARCHAR(12)   NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending', 'dispatched'))
);

-- Veículos de transporte
CREATE TABLE vehicles (
  id         VARCHAR(20)   PRIMARY KEY,
  max_weight NUMERIC(10,2) NOT NULL CHECK (max_weight > 0),  -- kg
  max_volume NUMERIC(10,3) NOT NULL CHECK (max_volume > 0),  -- m³
  status     VARCHAR(12)   NOT NULL DEFAULT 'available'
             CHECK (status IN ('available', 'busy', 'maintenance'))
);

-- Histórico de expedições
-- material_id UNIQUE garante que um material não é expedido duas vezes (RN08)
CREATE TABLE dispatches (
  id            SERIAL      PRIMARY KEY,
  material_id   VARCHAR(20) NOT NULL UNIQUE REFERENCES materials(id),
  vehicle_id    VARCHAR(20) NOT NULL REFERENCES vehicles(id),
  dispatched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Usuários da tela de login (issue #30)
-- A senha nunca fica em texto puro: password_hash guarda crypt(senha, gen_salt('bf')).
-- Para conferir: WHERE email = $1 AND password_hash = crypt($2, password_hash)
CREATE TABLE users (
  id            SERIAL       PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash TEXT         NOT NULL,
  role          VARCHAR(12)  NOT NULL DEFAULT 'operadora'
                CHECK (role IN ('operadora', 'admin'))
);

-- Acelera a busca dos pendentes, consulta mais usada pela priorização
CREATE INDEX idx_materials_status ON materials(status);
CREATE INDEX idx_dispatches_vehicle ON dispatches(vehicle_id);
