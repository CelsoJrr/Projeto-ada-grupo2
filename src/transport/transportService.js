const { VEHICLE_STATUS } = require('../shared/constants');

function isPositiveNumber(value) {
  return Number.isFinite(value) && value > 0;
}

function isValidVehicle(vehicle) {
  if (!vehicle) return false;

  return typeof vehicle.id === 'string'
    && vehicle.id.trim() !== ''
    && isPositiveNumber(vehicle.maxWeight)
    && isPositiveNumber(vehicle.maxVolume)
    && Object.values(VEHICLE_STATUS).includes(vehicle.status);
}

// Compatível: está disponível e aguenta o peso e o volume (igual à capacidade também serve).
function isCompatible(material, vehicle) {
  return vehicle.status === VEHICLE_STATUS.AVAILABLE
    && vehicle.maxWeight >= material.weight
    && vehicle.maxVolume >= material.volume;
}

// Devolve o veículo compatível de menor ID, ou null se nenhum servir.
// Percorre o array uma vez (O(v)), sem ordenar nem alterar o que recebeu.
function findCompatibleVehicle(material, vehicles) {
  let chosen = null;

  for (const vehicle of vehicles) {
    // Os IDs têm zeros à esquerda (VEI-001), então a ordem do texto é a ordem numérica.
    if (isCompatible(material, vehicle) && (chosen === null || vehicle.id < chosen.id)) {
      chosen = vehicle;
    }
  }

  return chosen;
}

// O repositório precisa ter listVehicles() assíncrona, como combinado na #2.
function createTransportService(repository) {
  // Lê sempre do repositório, para o estado dos veículos estar atualizado.
  async function listVehicles() {
    const vehicles = await repository.listVehicles();
    return vehicles.filter(isValidVehicle);
  }

  // Entrega concluída: libera um veículo ocupado para levar outro material.
  async function releaseVehicle(id) {
    const released = await repository.releaseVehicle(id);
    if (released) return released;

    // Nada mudou: descobre o motivo para devolver o erro certo.
    const vehicles = await repository.listVehicles();
    const found = vehicles.find((vehicle) => vehicle.id === id);
    const error = found
      ? new Error('O veículo não está ocupado')
      : new Error('Veículo não encontrado');
    error.code = found ? 'VEHICLE_NOT_BUSY' : 'VEHICLE_NOT_FOUND';
    error.statusCode = found ? 409 : 404;
    throw error;
  }

  return { listVehicles, releaseVehicle };
}

module.exports = { isValidVehicle, findCompatibleVehicle, createTransportService };
