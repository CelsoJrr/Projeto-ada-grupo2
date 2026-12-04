const { createReportService } = require('../src/reports/reportService');
const { createMaterialService } = require('../src/materials/materialService');
const { listMaterials: listMockMaterials } = require('../src/materials/mockMaterials');
const { listVehicles: listMockVehicles } = require('../src/transport/mockVehicles');
const priorityService = require('../src/priority/priorityService');
const { calculateTotalWeight } = require('../src/priority/totalWeight');

const REFERENCE_DATE = '2026-12-04';

function createReportContext({ materials, vehicles, dispatches }) {
  const materialService = createMaterialService({
    async listMaterials() {
      return materials.map((item) => ({ ...item }));
    },
  });

  const transportService = {
    async listVehicles() {
      return vehicles.map((item) => ({ ...item }));
    },
  };

  let weightCalculatorCalled = false;
  const wrappedPriorityService = {
    buildQueue: priorityService.buildQueue,
    calculateTotalWeight(list) {
      weightCalculatorCalled = true;
      return calculateTotalWeight(list);
    },
  };

  const dispatchRepository = {
    async listDispatches() {
      return dispatches.map((item) => ({ ...item }));
    },
  };

  const reportService = createReportService({
    materialService,
    transportService,
    priorityService: wrappedPriorityService,
    dispatchRepository,
  });

  return {
    reportService,
    wasWeightCalculatorCalled: () => weightCalculatorCalled,
  };
}

async function testSummaryWithIssue2Data() {
  const materials = await listMockMaterials();
  const vehicles = await listMockVehicles();
  const dispatches = [
    {
      id: 1,
      materialId: 'MAT-006',
      materialName: 'Painel elétrico',
      vehicleId: 'VEI-004',
      dispatchedAt: '2026-11-28T10:00:00.000Z',
    },
  ];

  const { reportService, wasWeightCalculatorCalled } = createReportContext({
    materials,
    vehicles,
    dispatches,
  });

  const summary = await reportService.getSummary();
  console.assert(summary.pendingCount === 5, 'resumo conta 5 pendentes');
  console.assert(summary.dispatchedCount === 1, 'resumo conta 1 expedido');
  console.assert(summary.availableVehicles === 3, 'resumo conta 3 veículos disponíveis');
  console.assert(summary.pendingTotalWeight === 18480, 'peso total dos pendentes é 18480 kg');
  console.assert(wasWeightCalculatorCalled(), 'resumo usa calculateTotalWeight');

  const history = await reportService.listDispatches();
  console.assert(
    history.length === 1 && history[0].materialId === 'MAT-006' && history[0].materialName === 'Painel elétrico',
    'listDispatches retorna o histórico do repositório',
  );
}

async function testRankingWithIssue2Data() {
  const materials = await listMockMaterials();
  const vehicles = await listMockVehicles();
  const { reportService } = createReportContext({ materials, vehicles, dispatches: [] });

  const ranking = await reportService.getRanking(REFERENCE_DATE);
  console.assert(ranking.referenceDate === REFERENCE_DATE, 'ranking inclui a data de referência');
  console.assert(ranking.items.length === 5, 'ranking lista apenas os 5 materiais pendentes');
  console.assert(
    ranking.items.map((item) => item.id).join(',') === 'MAT-005,MAT-001,MAT-002,MAT-003,MAT-004',
    'ranking segue a ordem esperada na #2',
  );

  const first = ranking.items[0];
  console.assert(
    first.position === 1
      && first.id === 'MAT-005'
      && first.name === 'Prensa hidráulica'
      && first.urgency === 'alta'
      && first.waitingDays === 14
      && first.urgencyPoints === 30
      && first.score === 72,
    'primeiro item do ranking segue o formato do contrato',
  );

  const last = ranking.items[4];
  console.assert(last.position === 5 && last.id === 'MAT-004' && last.score === 34, 'último item tem posição 5');
}

async function testEmptyPendingSummary() {
  const { reportService } = createReportContext({
    materials: [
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
    vehicles: [{ id: 'VEI-004', maxWeight: 5000, maxVolume: 20, status: 'busy' }],
    dispatches: [],
  });

  const summary = await reportService.getSummary();
  console.assert(
    summary.pendingCount === 0
      && summary.dispatchedCount === 1
      && summary.availableVehicles === 0
      && summary.pendingTotalWeight === 0,
    'resumo zera pendentes, veículos disponíveis e peso quando não há pendentes',
  );
}

async function runTests() {
  await testSummaryWithIssue2Data();
  await testRankingWithIssue2Data();
  await testEmptyPendingSummary();
}

runTests().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
