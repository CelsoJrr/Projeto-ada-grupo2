const { MATERIAL_STATUS, VEHICLE_STATUS } = require('../shared/constants');
const transportModule = require('../transport/transportService');

const NO_COMPATIBLE_VEHICLE_REASON = 'NO_COMPATIBLE_VEHICLE';
const NO_VIABLE_MATERIAL_REASON = 'NO_VIABLE_MATERIAL';
const NO_VIABLE_MATERIAL_MESSAGE = 'Nenhum material pendente tem veículo compatível disponível';

function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

function createDispatchService({
  materialService,
  transportService,
  priorityService,
  dispatchRepository,
}) {
  async function dispatchNext(referenceDate = getTodayDate()) {
    await materialService.load();

    const materials = materialService.listMaterials();
    const queue = priorityService.buildQueue(materials, referenceDate);
    const vehicles = await transportService.listVehicles();
    const findCompatibleVehicle =
      transportService.findCompatibleVehicle || transportModule.findCompatibleVehicle;

    if (typeof findCompatibleVehicle !== 'function') {
      throw new Error('findCompatibleVehicle não está disponível no transportService');
    }

    const skipped = [];
    const evaluatedIds = new Set();

    while (!queue.isEmpty()) {
      const queueItem = queue.dequeue();
      if (!queueItem) break;

      const material = queueItem.material || queueItem;
      if (!material || evaluatedIds.has(material.id)) {
        continue;
      }
      evaluatedIds.add(material.id);

      if (material.status !== MATERIAL_STATUS.PENDING) {
        continue;
      }

      const vehicle = findCompatibleVehicle(material, vehicles);
      if (!vehicle) {
        skipped.push({
          id: material.id,
          reason: NO_COMPATIBLE_VEHICLE_REASON,
        });
        continue;
      }

      const dispatch = await dispatchRepository.saveDispatch(material.id, vehicle.id);
      await materialService.load();

      const updatedMaterial =
        materialService.getMaterial(material.id)
        || { ...material, status: MATERIAL_STATUS.DISPATCHED };

      return {
        dispatched: true,
        material: updatedMaterial,
        vehicle: { ...vehicle, status: VEHICLE_STATUS.BUSY },
        dispatch,
        skipped,
      };
    }

    return {
      dispatched: false,
      reason: NO_VIABLE_MATERIAL_REASON,
      message: NO_VIABLE_MATERIAL_MESSAGE,
      skipped,
    };
  }

  return { dispatchNext };
}

module.exports = { createDispatchService };
