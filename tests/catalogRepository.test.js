// Precisa do PostgreSQL rodando e do .env configurado. Recarrega o seed.sql antes.
// Sem .env (PGDATABASE vazio), o teste é pulado para não quebrar o npm test de quem não tem o banco.
require('dotenv').config({ quiet: true });
if (!process.env.PGDATABASE) {
  process.exit(0); // sai em silêncio, como os outros testes
}

const pool = require('../src/database/pool');
const { resetDatabase } = require('../src/database/setup');
const {
  listMaterials, getMaterial, listVehicles, releaseVehicle,
} = require('../src/database/catalogRepository');

async function run() {
  await resetDatabase();

  const materials = await listMaterials();
  const vehicles = await listVehicles();
  console.assert(materials.length === 6, 'o seed tem 6 materiais');
  console.assert(vehicles.length === 5, 'o seed tem 5 veículos');

  const rolamento = await getMaterial('MAT-001');
  console.assert(typeof rolamento.weight === 'number', 'weight vem como Number');
  console.assert(typeof rolamento.volume === 'number', 'volume vem como Number');
  console.assert(/^\d{4}-\d{2}-\d{2}$/.test(rolamento.arrivalDate), 'arrivalDate no formato YYYY-MM-DD');
  console.assert(rolamento.arrivalDate === '2026-11-22', 'a data não muda por causa do fuso horário');
  console.assert(rolamento.name === 'Rolamento' && rolamento.urgency === 'media', 'campos no formato do contrato');

  console.assert(await getMaterial('MAT-999') === null, 'ID inexistente retorna null');

  console.assert(vehicles[0].id === 'VEI-001', 'veículos ordenados por ID');
  console.assert(typeof vehicles[0].maxWeight === 'number', 'maxWeight vem como Number');

  // Entrega concluída: VEI-004 está ocupado no seed
  const released = await releaseVehicle('VEI-004');
  console.assert(released && released.status === 'available', 'veículo ocupado fica disponível');
  console.assert((await listVehicles())[3].status === 'available', 'a mudança fica salva no banco');
  console.assert(await releaseVehicle('VEI-004') === null, 'veículo já livre não muda');
  console.assert(await releaseVehicle('VEI-003') === null, 'veículo em manutenção não é liberado');
  console.assert(await releaseVehicle('VEI-999') === null, 'ID inexistente retorna null');
  await resetDatabase(); // deixa o banco como o seed para os outros testes
}

run()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
