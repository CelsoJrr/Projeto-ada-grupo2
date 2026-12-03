-- FlowStock: dados extras para a apresentação (opcional)
-- Rode DEPOIS do seed.sql. Acrescenta 44 materiais, 7 veículos e 4 expedições.
-- Não use nos testes: eles esperam só os dados da issue #2 (6 materiais e 5 veículos).
-- Capacidades seguem categorias comuns no Brasil (van, VUC, toco, truck, carreta).
-- MAT-050 (caldeira) não cabe em nenhum veículo: mostra o caso 'nenhum viável'.

INSERT INTO materials (id, name, arrival_date, urgency, weight, volume, status) VALUES
  ('MAT-007', 'Válvula industrial', '2026-11-25', 'urgente', 95.00, 0.300, 'pending'),
  ('MAT-008', 'Transformador', '2026-11-18', 'baixa', 9500.00, 12.000, 'pending'),
  ('MAT-009', 'Bomba centrífuga', '2026-11-12', 'baixa', 186.75, 0.848, 'pending'),
  ('MAT-010', 'Compressor de ar', '2026-11-25', 'baixa', 741.88, 2.515, 'pending'),
  ('MAT-011', 'Redutor de velocidade', '2026-11-04', 'alta', 189.12, 0.738, 'pending'),
  ('MAT-012', 'Inversor de frequência', '2026-11-23', 'baixa', 24.84, 0.201, 'dispatched'),
  ('MAT-013', 'Painel elétrico', '2026-12-02', 'alta', 299.42, 2.370, 'pending'),
  ('MAT-014', 'Bobina de cabo elétrico', '2026-11-15', 'media', 576.35, 1.884, 'pending'),
  ('MAT-015', 'Lote de chapas de aço', '2026-11-07', 'baixa', 5035.23, 2.479, 'pending'),
  ('MAT-016', 'Feixe de tubos de aço carbono', '2026-11-19', 'media', 2194.68, 5.077, 'pending'),
  ('MAT-017', 'Feixe de perfis estruturais', '2026-11-08', 'media', 2959.95, 7.659, 'pending'),
  ('MAT-018', 'Rolo de correia transportadora', '2026-11-21', 'media', 1324.47, 3.518, 'pending'),
  ('MAT-019', 'Trocador de calor', '2026-11-09', 'media', 1979.70, 7.866, 'pending'),
  ('MAT-020', 'Gerador a diesel', '2026-11-20', 'baixa', 3432.14, 8.976, 'pending'),
  ('MAT-021', 'Tanque de aço inox', '2026-11-13', 'media', 1408.29, 12.341, 'pending'),
  ('MAT-022', 'Kit de vedação', '2026-12-01', 'alta', 16.84, 0.093, 'pending'),
  ('MAT-023', 'Caixa de filtros industriais', '2026-11-24', 'baixa', 107.98, 0.566, 'dispatched'),
  ('MAT-024', 'Acoplamento flexível', '2026-11-18', 'alta', 70.05, 0.091, 'pending'),
  ('MAT-025', 'Engrenagem helicoidal', '2026-11-21', 'baixa', 214.25, 0.451, 'pending'),
  ('MAT-026', 'Caixa de sensores', '2026-11-11', 'alta', 6.43, 0.145, 'pending'),
  ('MAT-027', 'Controlador lógico (CLP)', '2026-11-15', 'urgente', 13.39, 0.119, 'pending'),
  ('MAT-028', 'Tambores de óleo lubrificante', '2026-11-24', 'alta', 1488.16, 1.220, 'pending'),
  ('MAT-029', 'Disjuntor de média tensão', '2026-11-22', 'urgente', 344.00, 0.729, 'pending'),
  ('MAT-030', 'Ventilador industrial', '2026-12-01', 'media', 260.47, 0.913, 'pending'),
  ('MAT-031', 'Esteira modular', '2026-11-25', 'alta', 1364.00, 3.259, 'dispatched'),
  ('MAT-032', 'Empilhadeira', '2026-11-12', 'media', 3593.45, 8.744, 'pending'),
  ('MAT-033', 'Torno CNC', '2026-11-18', 'baixa', 5324.40, 12.466, 'pending'),
  ('MAT-034', 'Paletes de parafusos', '2026-11-15', 'alta', 762.74, 1.502, 'pending'),
  ('MAT-035', 'Cilindro hidráulico', '2026-11-04', 'alta', 195.80, 0.332, 'pending'),
  ('MAT-036', 'Mangueiras hidráulicas', '2026-11-28', 'alta', 124.03, 0.829, 'pending'),
  ('MAT-037', 'Quadro de comando', '2026-11-05', 'baixa', 113.63, 0.660, 'pending'),
  ('MAT-038', 'Rolamentos (caixa)', '2026-11-11', 'media', 105.60, 0.215, 'pending'),
  ('MAT-039', 'Bomba centrífuga', '2026-11-13', 'media', 322.86, 1.474, 'pending'),
  ('MAT-040', 'Compressor de ar', '2026-11-05', 'baixa', 708.17, 1.672, 'pending'),
  ('MAT-041', 'Redutor de velocidade', '2026-11-04', 'alta', 487.90, 1.015, 'pending'),
  ('MAT-042', 'Inversor de frequência', '2026-11-22', 'baixa', 28.21, 0.132, 'pending'),
  ('MAT-043', 'Painel elétrico', '2026-12-02', 'urgente', 637.93, 1.674, 'pending'),
  ('MAT-044', 'Bobina de cabo elétrico', '2026-11-27', 'urgente', 542.92, 2.369, 'dispatched'),
  ('MAT-045', 'Lote de chapas de aço', '2026-11-05', 'alta', 3193.78, 3.917, 'pending'),
  ('MAT-046', 'Feixe de tubos de aço carbono', '2026-11-13', 'baixa', 1882.10, 7.813, 'pending'),
  ('MAT-047', 'Feixe de perfis estruturais', '2026-11-15', 'urgente', 6650.95, 11.429, 'pending'),
  ('MAT-048', 'Rolo de correia transportadora', '2026-11-13', 'media', 1186.33, 1.780, 'pending'),
  ('MAT-049', 'Trocador de calor', '2026-11-21', 'media', 1326.80, 4.204, 'pending'),
  ('MAT-050', 'Caldeira industrial', '2026-11-15', 'alta', 32000.00, 70.000, 'pending');

INSERT INTO vehicles (id, max_weight, max_volume, status) VALUES
  ('VEI-006',   600.00,  2.000, 'busy'),  -- van
  ('VEI-007', 14000.00, 45.000, 'available'),  -- truck
  ('VEI-008', 27000.00, 90.000, 'available'),  -- carreta
  ('VEI-009',  1500.00,  8.000, 'maintenance'),  -- van grande
  ('VEI-010',  6000.00, 30.000, 'available'),  -- caminhão toco
  ('VEI-011', 14000.00, 48.000, 'busy'),  -- truck
  ('VEI-012',   700.00,  3.000, 'available');  -- utilitário

INSERT INTO dispatches (material_id, vehicle_id, dispatched_at) VALUES
  ('MAT-012', 'VEI-006', '2026-11-26T12:15:00Z'),
  ('MAT-023', 'VEI-006', '2026-11-27T17:40:00Z'),
  ('MAT-031', 'VEI-011', '2026-11-28T11:05:00Z'),
  ('MAT-044', 'VEI-011', '2026-11-30T19:20:00Z');
