const {
  isValidVehicle,
  findCompatibleVehicle,
  createTransportService,
} = require('../src/transport/transportService');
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

// Compatibilidade, com os veículos da #2.
async function testCompatibility() {
  const vehicles = await listVehicles();
  const find = (weight, volume, list = vehicles) => findCompatibleVehicle({ weight, volume }, list);
  const truck = { id: 'VEI-010', maxWeight: 1000, maxVolume: 4, status: 'available' };

  console.assert(find(100, 1, [{ ...truck, status: 'busy' }]) === null, 'veículo ocupado não é escolhido');
  console.assert(find(100, 1, [{ ...truck, status: 'maintenance' }]) === null, 'veículo em manutenção não é escolhido');
  console.assert(find(1001, 1, [truck]) === null, 'peso insuficiente não é escolhido');

  const vei005 = vehicles.filter((vehicle) => vehicle.id === 'VEI-005');
  console.assert(find(2500, 12, vei005) === null, 'MAT-004 não cabe no volume do VEI-005');
  console.assert(find(2500, 12).id === 'VEI-002', 'MAT-004 vai no VEI-002');
  console.assert(find(1000, 4, [truck]) === truck, 'capacidade exatamente igual é aceita');

  const smaller = { ...truck, id: 'VEI-002' };
  console.assert(find(100, 1, [truck, smaller]) === smaller, 'escolhe o menor ID fora de ordem');
  console.assert(find(100, 1, [smaller, truck]) === smaller, 'a ordem do array não muda a escolha');
  console.assert(find(15000, 20) === null, 'nenhum veículo leva o MAT-005');
  console.assert(find(100, 1, []) === null, 'lista vazia devolve null');

  const material = Object.freeze({ weight: 120, volume: 0.5 });
  const reversed = Object.freeze(vehicles.slice().reverse().map((vehicle) => Object.freeze(vehicle)));
  const before = JSON.stringify(reversed);
  console.assert(findCompatibleVehicle(material, reversed).id === 'VEI-001', 'MAT-001 vai no VEI-001');
  console.assert(JSON.stringify(reversed) === before, 'o array e os objetos continuam iguais');
}

async function testService() {
  const service = createTransportService({
    async listVehicles() {
      return [...(await listVehicles()), { id: 'VEI-099', maxWeight: 0, maxVolume: 1, status: 'available' }];
    },
  });
  const listed = await service.listVehicles();
  console.assert(listed.length === 5 && listed.every(isValidVehicle), 'o serviço devolve só veículos válidos');
}

// Entrega concluída: libera o veículo ou explica por que não liberou.
async function testRelease() {
  const vehicles = await listVehicles();
  const service = createTransportService({
    async listVehicles() { return vehicles; },
    async releaseVehicle(id) {
      const vehicle = vehicles.find((v) => v.id === id);
      if (!vehicle || vehicle.status !== 'busy') return null;
      vehicle.status = 'available';
      return { ...vehicle };
    },
  });

  const released = await service.releaseVehicle('VEI-004');
  console.assert(released.status === 'available', 'veículo ocupado é liberado');

  const errorOf = (id) => service.releaseVehicle(id).then(() => null, (error) => error);
  const notBusy = await errorOf('VEI-001');
  console.assert(notBusy.code === 'VEHICLE_NOT_BUSY' && notBusy.statusCode === 409, 'veículo livre dá 409');
  const missing = await errorOf('VEI-999');
  console.assert(missing.code === 'VEHICLE_NOT_FOUND' && missing.statusCode === 404, 'veículo inexistente dá 404');
}

testMock();
testCompatibility();
testService();
testRelease();
