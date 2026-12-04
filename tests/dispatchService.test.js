const { createDispatchService } = require('../src/dispatch/dispatchService');
const { createMaterialService } = require('../src/materials/materialService');
const { buildQueue } = require('../src/priority/priorityService');
const { listMaterials: listMockMaterials } = require('../src/materials/mockMaterials');
const { listVehicles: listMockVehicles } = require('../src/transport/mockVehicles');

const REFERENCE_DATE = '2026-12-04';

// Dublê seguindo o contrato da issue #6 enquanto #6 não entra na main.
function findCompatibleVehicleStub(material, vehicles) {
  let chosen = null;

  for (const vehicle of vehicles) {
    const isCompatible =
      vehicle.status === 'available'
      && vehicle.maxWeight >= material.weight
      && vehicle.maxVolume >= material.volume;

    if (isCompatible && (!chosen || vehicle.id.localeCompare(chosen.id) < 0)) {
      chosen = vehicle;
    }
  }

  return chosen;
}

async function createInMemoryEnvironment(customMaterials, customVehicles) {
  const materials = customMaterials
    ? customMaterials.map((item) => ({ ...item }))
    : await listMockMaterials();
  const vehicles = customVehicles
    ? customVehicles.map((item) => ({ ...item }))
    : await listMockVehicles();
  const dispatches = [];
  let saveCalls = 0;

  const materialRepository = {
    async listMaterials() {
      return materials.map((item) => ({ ...item }));
    },
  };

  const materialService = createMaterialService(materialRepository);
  const originalLoad = materialService.load;
  let loadCalls = 0;
  materialService.load = async () => {
    loadCalls += 1;
    return originalLoad();
  };

  const transportService = {
    async listVehicles() {
      return vehicles.map((item) => ({ ...item }));
    },
    findCompatibleVehicle: findCompatibleVehicleStub,
  };

  const dispatchRepository = {
    async saveDispatch(materialId, vehicleId) {
      saveCalls += 1;
      const material = materials.find((item) => item.id === materialId);
      const vehicle = vehicles.find((item) => item.id === vehicleId);

      if (!material || material.status !== 'pending' || !vehicle || vehicle.status !== 'available') {
        const error = new Error('Material não está pendente ou veículo não está disponível');
        error.code = 'NOT_ELIGIBLE';
        throw error;
      }

      material.status = 'dispatched';
      vehicle.status = 'busy';

      const dispatch = {
        id: dispatches.length + 2,
        materialId,
        vehicleId,
        dispatchedAt: '2026-12-04T13:00:00.000Z',
      };
      dispatches.push(dispatch);
      return { ...dispatch };
    },
  };

  const dispatchService = createDispatchService({
    materialService,
    transportService,
    priorityService: { buildQueue },
    dispatchRepository,
  });

  return {
    dispatchService,
    materialService,
    materials,
    vehicles,
    dispatches,
    getSaveCalls: () => saveCalls,
    getLoadCalls: () => loadCalls,
  };
}

async function testDispatchesHighestPriorityViableMaterial() {
  const env = await createInMemoryEnvironment(
    [
      {
        id: 'MAT-010',
        name: 'Motor elétrico',
        arrivalDate: '2026-12-01',
        urgency: 'media',
        weight: 200,
        volume: 1,
        status: 'pending',
      },
      {
        id: 'MAT-011',
        name: 'Bomba centrífuga',
        arrivalDate: '2026-11-28',
        urgency: 'urgente',
        weight: 400,
        volume: 2,
        status: 'pending',
      },
    ],
    [
      { id: 'VEI-002', maxWeight: 1000, maxVolume: 4, status: 'available' },
      { id: 'VEI-001', maxWeight: 1000, maxVolume: 4, status: 'available' },
    ],
  );

  const result = await env.dispatchService.dispatchNext(REFERENCE_DATE);
  console.assert(result.dispatched === true, 'expede o material viável');
  console.assert(result.material.id === 'MAT-011', 'escolhe o material de maior prioridade');
  console.assert(result.material.status === 'dispatched', 'retorna material atualizado como dispatched');
  console.assert(result.vehicle.id === 'VEI-001', 'escolhe o veículo compatível de menor ID');
  console.assert(result.vehicle.status === 'busy', 'retorna veículo marcado como busy');
  console.assert(
    result.dispatch.materialId === 'MAT-011' && result.dispatch.vehicleId === 'VEI-001',
    'retorna o registro da expedição',
  );
  console.assert(result.skipped.length === 0, 'nenhum material pulado');
  console.assert(env.getLoadCalls() === 2, 'chama load() antes e depois de salvar');
}

async function testSkipsIncompatibleAndFollowsIssue2Sequence() {
  const env = await createInMemoryEnvironment();

  // 1ª expedição: pula MAT-005 (15000 kg) e expede MAT-001 no VEI-001
  const first = await env.dispatchService.dispatchNext(REFERENCE_DATE);
  console.assert(first.dispatched === true, '1ª expedição ocorre');
  console.assert(first.material.id === 'MAT-001' && first.vehicle.id === 'VEI-001', '1ª expede MAT-001 no VEI-001');
  console.assert(
    first.skipped.length === 1
      && first.skipped[0].id === 'MAT-005'
      && first.skipped[0].reason === 'NO_COMPATIBLE_VEHICLE',
    '1ª pula MAT-005 com NO_COMPATIBLE_VEHICLE',
  );

  // 2ª expedição: MAT-001 já expedido não volta; pula MAT-005 e expede MAT-002 no VEI-002
  const second = await env.dispatchService.dispatchNext(REFERENCE_DATE);
  console.assert(second.dispatched === true, '2ª expedição ocorre');
  console.assert(second.material.id === 'MAT-002' && second.vehicle.id === 'VEI-002', '2ª expede MAT-002 no VEI-002');
  console.assert(
    second.skipped.length === 1 && second.skipped[0].id === 'MAT-005',
    '2ª continua pulando MAT-005 e não repete MAT-001',
  );

  // 3ª expedição: pula MAT-005 e expede MAT-003 no VEI-005
  const third = await env.dispatchService.dispatchNext(REFERENCE_DATE);
  console.assert(third.dispatched === true, '3ª expedição ocorre');
  console.assert(third.material.id === 'MAT-003' && third.vehicle.id === 'VEI-005', '3ª expede MAT-003 no VEI-005');

  // 4ª expedição: restam MAT-005 e MAT-004, ambos sem veículo; não toca no banco
  const saveCallsBeforeFourth = env.getSaveCalls();
  const fourth = await env.dispatchService.dispatchNext(REFERENCE_DATE);
  console.assert(fourth.dispatched === false, '4ª não expede nenhum');
  console.assert(fourth.reason === 'NO_VIABLE_MATERIAL', 'retorna NO_VIABLE_MATERIAL');
  console.assert(
    fourth.skipped.length === 2
      && fourth.skipped[0].id === 'MAT-005'
      && fourth.skipped[1].id === 'MAT-004'
      && fourth.skipped.every((item) => item.reason === 'NO_COMPATIBLE_VEHICLE'),
    'lista MAT-005 e MAT-004 em skipped',
  );
  console.assert(env.getSaveCalls() === saveCallsBeforeFourth, 'não chama saveDispatch quando nada é viável');
}

async function testDoesNotDispatchAlreadyDispatchedAndEvaluatesOncePerCall() {
  const env = await createInMemoryEnvironment(
    [
      {
        id: 'MAT-006',
        name: 'Painel elétrico',
        arrivalDate: '2026-11-25',
        urgency: 'media',
        weight: 300,
        volume: 2,
        status: 'dispatched',
      },
    ],
    [{ id: 'VEI-001', maxWeight: 1000, maxVolume: 4, status: 'available' }],
  );

  const onlyDispatched = await env.dispatchService.dispatchNext(REFERENCE_DATE);
  console.assert(onlyDispatched.dispatched === false, 'material já expedido não é expedido de novo');
  console.assert(onlyDispatched.skipped.length === 0, 'material já expedido não entra em skipped');
  console.assert(env.getSaveCalls() === 0, 'saveDispatch não é chamado para material já expedido');

  // Garante avaliação no máximo uma vez por chamada mesmo se buildQueue devolver duplicado.
  let evaluationCount = 0;
  const mat = {
    id: 'MAT-099',
    name: 'Peça pesada',
    arrivalDate: '2026-12-01',
    urgency: 'alta',
    weight: 99999,
    volume: 100,
    status: 'pending',
  };
  const queueWithDuplicate = {
    items: [{ material: mat }, { material: mat }],
    isEmpty() {
      return this.items.length === 0;
    },
    dequeue() {
      return this.items.shift() || null;
    },
  };

  const singleEvalService = createDispatchService({
    materialService: {
      async load() { return { total: 1, rejected: [] }; },
      listMaterials() { return [{ ...mat }]; },
      getMaterial() { return null; },
    },
    transportService: {
      async listVehicles() { return [{ id: 'VEI-001', maxWeight: 1000, maxVolume: 4, status: 'available' }]; },
      findCompatibleVehicle(material, vehicles) {
        evaluationCount += 1;
        return findCompatibleVehicleStub(material, vehicles);
      },
    },
    priorityService: {
      buildQueue() { return queueWithDuplicate; },
    },
    dispatchRepository: {
      async saveDispatch() { throw new Error('não deveria salvar'); },
    },
  });

  const duplicateResult = await singleEvalService.dispatchNext(REFERENCE_DATE);
  console.assert(duplicateResult.dispatched === false, 'sem veículo não expede');
  console.assert(evaluationCount === 1, 'cada material é avaliado no máximo uma vez por chamada');
  console.assert(duplicateResult.skipped.length === 1, 'skipped não duplica o mesmo material');
}

async function testPropagatesSaveDispatchErrorWithoutPartialState() {
  const env = await createInMemoryEnvironment(
    [
      {
        id: 'MAT-001',
        name: 'Rolamento',
        arrivalDate: '2026-11-22',
        urgency: 'media',
        weight: 120,
        volume: 0.5,
        status: 'pending',
      },
    ],
    [{ id: 'VEI-001', maxWeight: 1000, maxVolume: 4, status: 'busy' }],
  );

  // Simula divergência entre leitura e gravação: veículo parece disponível, mas o banco rejeita.
  const staleTransportService = {
    async listVehicles() {
      return [{ id: 'VEI-001', maxWeight: 1000, maxVolume: 4, status: 'available' }];
    },
    findCompatibleVehicle: findCompatibleVehicleStub,
  };

  const failingDispatchRepository = {
    async saveDispatch() {
      const error = new Error('Material não está pendente ou veículo não está disponível');
      error.code = 'NOT_ELIGIBLE';
      throw error;
    },
  };

  const service = createDispatchService({
    materialService: env.materialService,
    transportService: staleTransportService,
    priorityService: { buildQueue },
    dispatchRepository: failingDispatchRepository,
  });

  let caughtError = null;
  try {
    await service.dispatchNext(REFERENCE_DATE);
  } catch (error) {
    caughtError = error;
  }

  console.assert(caughtError !== null && caughtError.code === 'NOT_ELIGIBLE', 'repassa erro NOT_ELIGIBLE do saveDispatch');
  console.assert(env.getLoadCalls() === 1, 'não chama load() pela segunda vez quando saveDispatch falha');
  console.assert(env.materials[0].status === 'pending', 'material continua pendente sem estado parcial');
}

async function runTests() {
  await testDispatchesHighestPriorityViableMaterial();
  await testSkipsIncompatibleAndFollowsIssue2Sequence();
  await testDoesNotDispatchAlreadyDispatchedAndEvaluatesOncePerCall();
  await testPropagatesSaveDispatchErrorWithoutPartialState();
}

runTests().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
