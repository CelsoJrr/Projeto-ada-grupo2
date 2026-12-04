require('dotenv').config({ quiet: true });

const fs = require('node:fs');
const path = require('node:path');
const express = require('express');

const { MATERIAL_STATUS, VEHICLE_STATUS } = require('./shared/constants');
const mockMaterials = require('./materials/mockMaterials');
const mockVehicles = require('./transport/mockVehicles');
const { createMaterialService } = require('./materials/materialService');
const transportModule = require('./transport/transportService');
const priorityService = require('./priority/priorityService');
const { createDispatchService } = require('./dispatch/dispatchService');
const { createReportService } = require('./reports/reportService');
const createDispatchRoutes = require('./routes/dispatchRoutes');
const catalogRepository = require('./database/catalogRepository');
const dispatchRepository = require('./database/dispatchRepository');

// Fallback temporário enquanto a issue #6 não entra na main.
function findCompatibleVehicleFallback(material, vehicles) {
  let chosen = null;

  for (const vehicle of vehicles) {
    const isCompatible =
      vehicle.status === VEHICLE_STATUS.AVAILABLE
      && vehicle.maxWeight >= material.weight
      && vehicle.maxVolume >= material.volume;

    if (isCompatible && (!chosen || vehicle.id.localeCompare(chosen.id) < 0)) {
      chosen = vehicle;
    }
  }

  return chosen;
}

function createTransportServiceFallback(repository) {
  async function listVehicles() {
    const vehicles = await repository.listVehicles();
    return vehicles.filter(transportModule.isValidVehicle).map((vehicle) => ({ ...vehicle }));
  }

  return { listVehicles, findCompatibleVehicle: findCompatibleVehicleFallback };
}

/**
 * Repositórios simulados em memória usando os dados da #2 até a ligação com o PostgreSQL.
 */
function createMockRepositories() {
  let initialized = false;
  let materials = [];
  let vehicles = [];
  const dispatches = [
    {
      id: 1,
      materialId: 'MAT-006',
      materialName: 'Painel elétrico',
      vehicleId: 'VEI-004',
      dispatchedAt: '2026-11-28T10:00:00.000Z',
    },
  ];

  async function ensureInitialized() {
    if (initialized) return;
    materials = await mockMaterials.listMaterials();
    vehicles = await mockVehicles.listVehicles();
    initialized = true;
  }

  return {
    async listMaterials() {
      await ensureInitialized();
      return materials.map((material) => ({ ...material }));
    },
    async getMaterial(id) {
      await ensureInitialized();
      const found = materials.find((material) => material.id === id);
      return found ? { ...found } : null;
    },
    async listVehicles() {
      await ensureInitialized();
      return vehicles.map((vehicle) => ({ ...vehicle }));
    },
    async listDispatches() {
      await ensureInitialized();
      return dispatches.slice().reverse().map((dispatch) => ({ ...dispatch }));
    },
    async saveDispatch(materialId, vehicleId) {
      await ensureInitialized();
      const material = materials.find((item) => item.id === materialId);
      const vehicle = vehicles.find((item) => item.id === vehicleId);

      if (
        !material
        || material.status !== MATERIAL_STATUS.PENDING
        || !vehicle
        || vehicle.status !== VEHICLE_STATUS.AVAILABLE
      ) {
        const error = new Error('Material não está pendente ou veículo não está disponível');
        error.code = 'NOT_ELIGIBLE';
        throw error;
      }

      material.status = MATERIAL_STATUS.DISPATCHED;
      vehicle.status = VEHICLE_STATUS.BUSY;

      const record = {
        id: dispatches.length + 1,
        materialId: material.id,
        vehicleId: vehicle.id,
        dispatchedAt: new Date().toISOString(),
      };
      dispatches.push({ ...record, materialName: material.name });
      return record;
    },
    async releaseVehicle(id) {
      await ensureInitialized();
      const vehicle = vehicles.find((item) => item.id === id);
      if (!vehicle || vehicle.status !== VEHICLE_STATUS.BUSY) return null;
      vehicle.status = VEHICLE_STATUS.AVAILABLE;
      return { ...vehicle };
    },
  };
}

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Com o .env preenchido, os dados vêm do PostgreSQL (Integrante 4).
// Sem o .env, o sistema usa os dados simulados, para rodar sem banco.
const usingDatabase = Boolean(process.env.PGDATABASE);
const repositories = usingDatabase
  ? { ...catalogRepository, ...dispatchRepository }
  : createMockRepositories();

// Serviços (Integrantes 1, 2 e 3)
const materialService = createMaterialService(repositories);
const transportService =
  typeof transportModule.createTransportService === 'function'
    ? transportModule.createTransportService(repositories)
    : createTransportServiceFallback(repositories);
const dispatchService = createDispatchService({
  materialService,
  transportService,
  priorityService,
  dispatchRepository: repositories,
});
const reportService = createReportService({
  materialService,
  transportService,
  priorityService,
  dispatchRepository: repositories,
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

// Registra catalogRoutes assim que o arquivo da issue #7 estiver presente na main.
const catalogRoutesPath = path.join(__dirname, 'routes', 'catalogRoutes.js');
if (fs.existsSync(catalogRoutesPath)) {
  const catalogRoutesModule = require(catalogRoutesPath);
  const createCatalogRoutes = catalogRoutesModule.createCatalogRoutes || catalogRoutesModule;
  app.use('/api', createCatalogRoutes({ materialService, transportService }));
}

app.use('/api', createDispatchRoutes({ dispatchService, reportService }));

// 404 para rotas /api desconhecidas
app.use('/api', (req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'Rota não encontrada',
    },
  });
});

// Middleware de erro padrão ({ error: { code, message } })
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const status = Number.isInteger(err.statusCode)
    ? err.statusCode
    : Number.isInteger(err.status)
      ? err.status
      : 500;
  const code = err.code || (status === 404 ? 'NOT_FOUND' : status < 500 ? 'BAD_REQUEST' : 'INTERNAL_ERROR');
  const message = err.message || 'Erro interno do servidor';

  res.status(status).json({
    error: {
      code,
      message,
    },
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Servidor FlowStock rodando em http://localhost:${PORT}`);
    console.log(usingDatabase ? 'Dados: PostgreSQL' : 'Dados: simulados (sem .env)');
  });
}

module.exports = app;
