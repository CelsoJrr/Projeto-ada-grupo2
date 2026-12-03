const { calculatePriority, comparePriority } = require('./priorityCalculator');
const { createPriorityQueue } = require('./priorityQueue');

function buildQueue(materials, referenceDate) {
  const queue = createPriorityQueue(comparePriority);

  for (const material of materials) {
    if (material.status === 'pending') {
      queue.enqueue({ material, ...calculatePriority(material, referenceDate) });
    }
  }

  return queue;
}

module.exports = { buildQueue };
