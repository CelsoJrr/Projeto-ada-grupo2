-- FlowStock: dados fictícios compartilhados (issue #2)
-- Rode depois do schema.sql. São os mesmos registros dos mocks (Integrante 1)
-- e do JSON simulado (Integrante 5); os testes do grupo dependem deles.
-- Data de referência dos testes: 2026-12-04. Pesos em kg, volumes em m³.

INSERT INTO materials (id, name, arrival_date, urgency, weight, volume, status) VALUES
  ('MAT-001', 'Rolamento', '2026-11-22', 'media', 120.00, 0.500, 'pending'),
  ('MAT-002', 'Componente mecânico', '2026-12-02', 'urgente', 800.00, 3.000, 'pending'),
  ('MAT-003', 'Peça de reposição', '2026-11-29', 'alta', 60.00, 0.300, 'pending'),
  ('MAT-004', 'Equipamento', '2026-11-26', 'baixa', 2500.00, 12.000, 'pending'),
  ('MAT-005', 'Prensa hidráulica', '2026-11-20', 'alta', 15000.00, 20.000, 'pending'),
  ('MAT-006', 'Painel elétrico', '2026-11-25', 'media', 300.00, 2.000, 'dispatched');

INSERT INTO vehicles (id, max_weight, max_volume, status) VALUES
  ('VEI-001',  1000.00,  4.000, 'available'),    -- menor ID entre os compatíveis
  ('VEI-002',  3000.00, 15.000, 'available'),    -- único que leva o Equipamento
  ('VEI-003', 10000.00, 30.000, 'maintenance'),  -- em manutenção
  ('VEI-004',  5000.00, 20.000, 'busy'),         -- ocupado
  ('VEI-005',  3000.00,  6.000, 'available');    -- peso suficiente, volume insuficiente

-- Histórico inicial: por isso o VEI-004 está ocupado
INSERT INTO dispatches (material_id, vehicle_id, dispatched_at) VALUES
  ('MAT-006', 'VEI-004', '2026-11-28T10:00:00Z');

-- Usuários de teste da tela de login (issue #30). Emails e senhas fictícios.
-- admin@flowstock.com.br / admin  ·  carla.lima@flowstock.com.br / 123456
INSERT INTO users (name, email, password_hash, role) VALUES
  ('Administrador', 'admin@flowstock.com.br', crypt('admin', gen_salt('bf')), 'admin'),
  ('Carla Lima', 'carla.lima@flowstock.com.br', crypt('123456', gen_salt('bf')), 'operadora');
