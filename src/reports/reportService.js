const { MATERIAL_STATUS, VEHICLE_STATUS } = require('../shared/constants');
const defaultPriorityService = require('../priority/priorityService');
const { calculateTotalWeight: defaultCalculateTotalWeight } = require('../priority/totalWeight');

function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Cria o serviço de relatórios responsável por ranking, resumo e histórico.
 */
function createReportService({
  materialService,
  transportService,
  priorityService = defaultPriorityService,
  dispatchRepository,
}) {
  const buildQueue = priorityService.buildQueue || defaultPriorityService.buildQueue;
  const calculateTotalWeight =
    priorityService.calculateTotalWeight || defaultCalculateTotalWeight;

  async function getRanking(referenceDate = getTodayDate()) {
    await materialService.load();

    const queue = buildQueue(materialService.listMaterials(), referenceDate);
    const items = queue.toArray().map((entry, index) => ({
      position: index + 1,
      id: entry.material.id,
      name: entry.material.name,
      urgency: entry.material.urgency,
      waitingDays: entry.waitingDays,
      urgencyPoints: entry.urgencyPoints,
      score: entry.score,
    }));

    return { referenceDate, items };
  }

  async function getSummary() {
    await materialService.load();

    const materials = materialService.listMaterials();
    const vehicles = await transportService.listVehicles();

    let pendingCount = 0;
    let dispatchedCount = 0;

    for (const material of materials) {
      if (material.status === MATERIAL_STATUS.PENDING) {
        pendingCount += 1;
      } else if (material.status === MATERIAL_STATUS.DISPATCHED) {
        dispatchedCount += 1;
      }
    }

    const availableVehicles = vehicles.filter(
      (vehicle) => vehicle.status === VEHICLE_STATUS.AVAILABLE,
    ).length;

    return {
      pendingCount,
      dispatchedCount,
      availableVehicles,
      pendingTotalWeight: calculateTotalWeight(materials),
    };
  }

  async function listDispatches() {
    return dispatchRepository.listDispatches();
  }

  return { getRanking, getSummary, listDispatches };
}

module.exports = { createReportService };
