require('./fixtures/catalogConstants');
const { isValidVehicle } = require('../src/transport/transportService');
const { listVehicles } = require('../src/transport/mockVehicles');

const valid = { id: 'VEI-001', maxWeight: 1000, maxVolume: 4, status: 'available' };

console.assert(isValidVehicle(valid), 'veículo válido passa');
console.assert(!isValidVehicle(null), 'veículo ausente é rejeitado');

for (const field of Object.keys(valid)) {
  const incomplete = { ...valid };
  delete incomplete[field];
  console.assert(!isValidVehicle(incomplete), `veículo sem ${field} é rejeitado`);
}

const invalidChanges = [
  { maxWeight: 0 }, { maxWeight: -10 }, { maxWeight: '1000' },
  { maxVolume: 0 }, { maxVolume: -1 },
  { status: 'broken' }, { id: '' },
];

for (const change of invalidChanges) {
  console.assert(!isValidVehicle({ ...valid, ...change }), `deveria rejeitar ${JSON.stringify(change)}`);
}

async function testMock() {
  const vehicles = await listVehicles();
  console.assert(vehicles.length === 5, 'o mock tem os 5 veículos da #2');
  console.assert(vehicles.every(isValidVehicle), 'todos os veículos do mock são válidos');

  vehicles[0].status = 'busy';
  vehicles.pop();
  const again = await listVehicles();
  console.assert(again.length === 5 && again[0].status === 'available', 'listVehicles devolve cópias');
}

testMock();
