require('./fixtures/priorityCalculator');
const { buildQueue } = require('../src/priority/priorityService');
const { materials, referenceDate } = require('./fixtures/priorityMaterials');

const queue = buildQueue(materials, referenceDate);
const ranking = queue.toArray();
const expectedIds = ['MAT-005', 'MAT-001', 'MAT-002', 'MAT-003', 'MAT-004'];
const rankedIds = ranking.map(({ material }) => material.id);

console.assert(queue.size() === expectedIds.length, 'a fila contém os cinco pendentes');
console.assert(!rankedIds.includes('MAT-006'), 'um material expedido não entra na fila');
console.assert(rankedIds.join(',') === expectedIds.join(','), 'o ranking segue a ordem da issue #2');

const first = queue.dequeue();
console.assert(first.material === materials[4], 'dequeue retorna a prensa hidráulica primeiro');
console.assert(first.urgencyPoints === 30 && first.waitingDays === 14 && first.score === 72,
  'o item da fila inclui os dados que justificam a pontuação');
console.assert(buildQueue([], referenceDate).isEmpty(), 'uma lista vazia gera uma fila vazia');
