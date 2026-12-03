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

module.exports = { isValidVehicle };
