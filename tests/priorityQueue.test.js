const { createPriorityQueue } = require('../src/priority/priorityQueue');
const { comparePriority } = require('./fixtures/priorityCalculator');

const compareNumbers = (first, second) => second - first;
const emptyQueue = createPriorityQueue(compareNumbers);

console.assert(emptyQueue.isEmpty(), 'uma fila nova está vazia');
console.assert(emptyQueue.size() === 0, 'uma fila nova tem tamanho zero');
console.assert(emptyQueue.dequeue() === null, 'dequeue retorna null na fila vazia');
console.assert(emptyQueue.peek() === null, 'peek retorna null na fila vazia');
console.assert(emptyQueue.toArray().length === 0, 'toArray retorna uma lista vazia na fila vazia');

const insertionOrders = [
  [34, 56, 45, 46],
  [56, 46, 45, 34],
  [34, 45, 46, 56],
];

for (const order of insertionOrders) {
  const queue = createPriorityQueue(compareNumbers);
  for (const score of order) queue.enqueue(score);

  console.assert(queue.peek() === 56, 'peek consulta a maior prioridade');
  console.assert(queue.size() === order.length, 'peek preserva o tamanho da fila');
  console.assert(queue.toArray().join(',') === '56,46,45,34', 'toArray segue a ordem de expedição');

  queue.toArray().pop();
  console.assert(queue.size() === order.length, 'alterar a cópia preserva a fila');

  const removed = [queue.dequeue(), queue.dequeue(), queue.dequeue(), queue.dequeue()];
  console.assert(removed.join(',') === '56,46,45,34', 'dequeue remove da maior para a menor prioridade');
  console.assert(queue.isEmpty() && queue.dequeue() === null, 'a fila esvazia após a última remoção');
}

const queue = createPriorityQueue(comparePriority);
const newer = { material: { id: 'MAT-001', arrivalDate: '2026-11-23' }, score: 56 };
const older = { material: { id: 'MAT-003', arrivalDate: '2026-11-22' }, score: 56 };
const smallerId = { material: { id: 'MAT-002', arrivalDate: '2026-11-22' }, score: 56 };

queue.enqueue(older);
queue.enqueue(newer);
queue.enqueue(smallerId);

console.assert(queue.dequeue() === smallerId, 'com a mesma data, sai primeiro o menor ID');
console.assert(queue.dequeue() === older, 'com a mesma pontuação, a data mais antiga tem prioridade');
console.assert(queue.dequeue() === newer, 'o material mais recente sai por último no empate');
