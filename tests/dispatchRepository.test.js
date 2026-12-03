// Precisa do PostgreSQL rodando e do .env configurado. Recarrega o seed.sql antes.
// Sem .env (PGDATABASE vazio), o teste é pulado para não quebrar o npm test de quem não tem o banco.
require('dotenv').config({ quiet: true });
if (!process.env.PGDATABASE) {
  console.log('dispatchRepository.test.js pulado: configure o .env para testar com o banco');
  process.exit(0);
}

const { execFileSync } = require('child_process');
const path = require('path');
const pool = require('../src/database/pool');
const { resetDatabase } = require('../src/database/setup');
const { getMaterial, listVehicles } = require('../src/database/catalogRepository');
const { listDispatches, saveDispatch } = require('../src/database/dispatchRepository');

async function vehicleStatus(id) {
  const vehicles = await listVehicles();
  return vehicles.find((vehicle) => vehicle.id === id).status;
}

// Espera o erro NOT_ELIGIBLE; devolve true se ele veio
async function failsNotEligible(materialId, vehicleId) {
  try {
    await saveDispatch(materialId, vehicleId);
    return false;
  } catch (error) {
    return error.code === 'NOT_ELIGIBLE';
  }
}

async function run() {
  await resetDatabase();

  // Histórico inicial do seed
  const initial = await listDispatches();
  console.assert(initial.length === 1, 'o seed tem 1 expedição');
  console.assert(initial[0].materialName === 'Painel elétrico', 'o histórico traz o nome do material');
  console.assert(initial[0].dispatchedAt === '2026-11-28T10:00:00.000Z', 'dispatchedAt no formato ISO');

  // Expedição válida: muda os dois estados e cria o registro
  const dispatch = await saveDispatch('MAT-001', 'VEI-001');
  console.assert(dispatch.materialId === 'MAT-001' && dispatch.vehicleId === 'VEI-001', 'retorna a expedição criada');
  console.assert(typeof dispatch.id === 'number' && !isNaN(Date.parse(dispatch.dispatchedAt)), 'retorna id e data');
  console.assert((await getMaterial('MAT-001')).status === 'dispatched', 'material fica dispatched');
  console.assert(await vehicleStatus('VEI-001') === 'busy', 'veículo fica busy');
  const history = await listDispatches();
  console.assert(history.length === 2, 'o histórico ganha 1 registro');
  console.assert(history[0].materialId === 'MAT-001', 'a mais recente vem primeiro');

  // Material já expedido: NOT_ELIGIBLE e nada muda
  console.assert(await failsNotEligible('MAT-001', 'VEI-002'), 'material já expedido dá NOT_ELIGIBLE');
  console.assert(await vehicleStatus('VEI-002') === 'available', 'o veículo continua disponível');

  // Veículo ocupado: NOT_ELIGIBLE e o material continua pendente (rollback)
  console.assert(await failsNotEligible('MAT-002', 'VEI-004'), 'veículo ocupado dá NOT_ELIGIBLE');
  console.assert((await getMaterial('MAT-002')).status === 'pending', 'rollback: o material continua pendente');
  console.assert((await listDispatches()).length === 2, 'nenhum registro novo no histórico');

  // Os dados continuam lá depois de reiniciar: um processo novo, com outra conexão, lê o histórico
  const repoPath = path.join(__dirname, '..', 'src', 'database', 'dispatchRepository.js');
  const output = execFileSync(process.execPath, ['-e', `
    const pool = require(${JSON.stringify(path.join(__dirname, '..', 'src', 'database', 'pool.js'))});
    require(${JSON.stringify(repoPath)}).listDispatches()
      .then((list) => console.log(list.length))
      .finally(() => pool.end());
  `]).toString().trim();
  console.assert(output === '2', 'os dados continuam no banco depois de reiniciar');
}

run()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
