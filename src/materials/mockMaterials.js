// Dados fictícios da issue #2. Imitam o catalogRepository até o banco ficar pronto.
const materials = [
  { id: 'MAT-001', name: 'Rolamento', arrivalDate: '2026-11-22', urgency: 'media', weight: 120, volume: 0.5, status: 'pending' },
  { id: 'MAT-002', name: 'Componente mecânico', arrivalDate: '2026-12-02', urgency: 'urgente', weight: 800, volume: 3, status: 'pending' },
  { id: 'MAT-003', name: 'Peça de reposição', arrivalDate: '2026-11-29', urgency: 'alta', weight: 60, volume: 0.3, status: 'pending' },
  { id: 'MAT-004', name: 'Equipamento', arrivalDate: '2026-11-26', urgency: 'baixa', weight: 2500, volume: 12, status: 'pending' },
  { id: 'MAT-005', name: 'Prensa hidráulica', arrivalDate: '2026-11-20', urgency: 'alta', weight: 15000, volume: 20, status: 'pending' },
  { id: 'MAT-006', name: 'Painel elétrico', arrivalDate: '2026-11-25', urgency: 'media', weight: 300, volume: 2, status: 'dispatched' },
];

// Devolve cópias para que quem recebe não altere os dados originais.
async function listMaterials() {
  return materials.map((material) => ({ ...material }));
}

async function getMaterial(id) {
  const found = materials.find((material) => material.id === id);
  return found ? { ...found } : null;
}

module.exports = { listMaterials, getMaterial };
