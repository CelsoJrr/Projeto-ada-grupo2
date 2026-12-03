// Dados fictícios da issue #2. Imitam o catalogRepository até o banco ficar pronto.
const vehicles = [
  { id: 'VEI-001', maxWeight: 1000, maxVolume: 4, status: 'available' },
  { id: 'VEI-002', maxWeight: 3000, maxVolume: 15, status: 'available' },
  { id: 'VEI-003', maxWeight: 10000, maxVolume: 30, status: 'maintenance' },
  { id: 'VEI-004', maxWeight: 5000, maxVolume: 20, status: 'busy' },
  { id: 'VEI-005', maxWeight: 3000, maxVolume: 6, status: 'available' },
];

// Devolve cópias para que quem recebe não altere os dados originais.
async function listVehicles() {
  return vehicles.map((vehicle) => ({ ...vehicle }));
}

module.exports = { listVehicles };
