const { URGENCY_POINTS } = require('../shared/constants');

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

function calculateWaitingDays(arrivalDate, referenceDate) {
  const elapsed = Date.parse(referenceDate) - Date.parse(arrivalDate);
  return Math.max(0, Math.floor(elapsed / MILLISECONDS_PER_DAY));
}

function calculatePriority(material, referenceDate) {
  const urgencyPoints = URGENCY_POINTS[material.urgency];
  const waitingDays = calculateWaitingDays(material.arrivalDate, referenceDate);
  const score = urgencyPoints + 3 * waitingDays;

  return { urgencyPoints, waitingDays, score };
}

function comparePriority(first, second) {
  const scoreOrder = second.score - first.score;
  if (scoreOrder !== 0) return scoreOrder;

  const arrivalOrder = first.material.arrivalDate.localeCompare(second.material.arrivalDate);
  if (arrivalOrder !== 0) return arrivalOrder;

  return first.material.id.localeCompare(second.material.id);
}

module.exports = { calculateWaitingDays, calculatePriority, comparePriority };
