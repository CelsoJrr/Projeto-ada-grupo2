// Sobe um servidor só com as rotas do catálogo, usando os mocks da #2.
const express = require('express');
const createCatalogRoutes = require('../src/routes/catalogRoutes');
const { createMaterialService } = require('../src/materials/materialService');
const { createTransportService } = require('../src/transport/transportService');
const mockMaterials = require('../src/materials/mockMaterials');
const mockVehicles = require('../src/transport/mockVehicles');

async function withServer(materialRepository, run) {
  const app = express();
  app.use('/api', createCatalogRoutes({
    materialService: createMaterialService(materialRepository),
    transportService: createTransportService(mockVehicles),
  }));
  // Faz o papel do middleware de erro do app.js.
  app.use((error, req, res, next) => res.status(500).json({ error: { code: 'INTERNAL_ERROR' } }));

  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));

  async function get(path) {
    const response = await fetch(`http://localhost:${server.address().port}${path}`);
    return { status: response.status, body: await response.json() };
  }

  try {
    await run(get);
  } finally {
    server.close();
  }
}

async function runTests() {
  await withServer(mockMaterials, async (get) => {
    const list = await get('/api/materials');
    console.assert(list.status === 200 && list.body.length === 6, 'lista os 6 materiais');

    const one = await get('/api/materials?id=MAT-001');
    console.assert(one.status === 200 && one.body.name === 'Rolamento', 'busca devolve um objeto');

    for (const query of ['id=MAT-999', 'id=', 'id=MAT-001&id=MAT-002']) {
      const missing = await get(`/api/materials?${query}`);
      console.assert(
        missing.status === 404
          && missing.body.error.code === 'MATERIAL_NOT_FOUND'
          && missing.body.error.message === 'Material não encontrado',
        `${query} responde 404`,
      );
    }

    const vehicles = await get('/api/vehicles');
    console.assert(vehicles.status === 200 && vehicles.body.length === 5, 'lista os 5 veículos');
    console.assert(vehicles.body[3].status === 'busy', 'veículos vêm com o estado');
  });

  // POST /api/vehicles/:id/release, com um repositório em memória
  const fleet = await mockVehicles.listVehicles();
  const app = express();
  app.use('/api', createCatalogRoutes({
    materialService: createMaterialService(mockMaterials),
    transportService: createTransportService({
      async listVehicles() { return fleet; },
      async releaseVehicle(id) {
        const vehicle = fleet.find((v) => v.id === id);
        if (!vehicle || vehicle.status !== 'busy') return null;
        vehicle.status = 'available';
        return { ...vehicle };
      },
    }),
  }));
  app.use((error, req, res, next) => res.status(error.statusCode || 500).json({ error: { code: error.code } }));
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const post = async (path) => {
    const response = await fetch(`http://localhost:${server.address().port}${path}`, { method: 'POST' });
    return { status: response.status, body: await response.json() };
  };
  try {
    const ok = await post('/api/vehicles/VEI-004/release');
    console.assert(ok.status === 200 && ok.body.status === 'available', 'libera o veículo ocupado');
    const again = await post('/api/vehicles/VEI-004/release');
    console.assert(again.status === 409 && again.body.error.code === 'VEHICLE_NOT_BUSY', 'veículo livre responde 409');
    const missing = await post('/api/vehicles/VEI-999/release');
    console.assert(missing.status === 404 && missing.body.error.code === 'VEHICLE_NOT_FOUND', 'veículo inexistente responde 404');
  } finally {
    server.close();
  }

  const failing = { async listMaterials() { throw new Error('banco fora do ar'); } };
  await withServer(failing, async (get) => {
    const response = await get('/api/materials');
    console.assert(response.status === 500, 'erro do repositório chega ao middleware de erro');
  });
}

runTests();
