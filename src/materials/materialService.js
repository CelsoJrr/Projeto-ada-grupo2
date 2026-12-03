const { URGENCY_POINTS, MATERIAL_STATUS } = require('../shared/constants');

function isFilledText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function isPositiveNumber(value) {
  return Number.isFinite(value) && value > 0;
}

// Aceita só 'YYYY-MM-DD' de um dia que existe no calendário.
function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00Z`);
  // O Date transforma 30/02 em março, por isso comparamos com o texto original.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function isValidMaterial(material) {
  if (!material) return false;

  return isFilledText(material.id)
    && isFilledText(material.name)
    && isValidDate(material.arrivalDate)
    && Object.keys(URGENCY_POINTS).includes(material.urgency)
    && isPositiveNumber(material.weight)
    && isPositiveNumber(material.volume)
    && Object.values(MATERIAL_STATUS).includes(material.status);
}

module.exports = { isValidMaterial };
