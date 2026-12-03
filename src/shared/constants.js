const URGENCY_POINTS = Object.freeze({
  baixa: 10,
  media: 20,
  alta: 30,
  urgente: 40,
});

const MATERIAL_STATUS = Object.freeze({
  PENDING: 'pending',
  DISPATCHED: 'dispatched',
});

const VEHICLE_STATUS = Object.freeze({
  AVAILABLE: 'available',
  BUSY: 'busy',
  MAINTENANCE: 'maintenance',
});

module.exports = {
  URGENCY_POINTS,
  MATERIAL_STATUS,
  VEHICLE_STATUS,
};
