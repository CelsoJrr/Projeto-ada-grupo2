const {
  calculateWaitingDays,
  calculatePriority,
  comparePriority,
} = require('./fixtures/priorityCalculator');

const referenceDate = '2026-12-04';

const scores = [
  ['Rolamento', 'media', '2026-11-22', 20, 12, 56],
  ['Componente mecânico', 'urgente', '2026-12-02', 40, 2, 46],
  ['Peça de reposição', 'alta', '2026-11-29', 30, 5, 45],
  ['Equipamento', 'baixa', '2026-11-26', 10, 8, 34],
];

for (const [name, urgency, arrivalDate, expectedUrgency, expectedDays, expectedScore] of scores) {
  const material = Object.freeze({ name, urgency, arrivalDate });
  const { urgencyPoints, waitingDays, score } = calculatePriority(material, referenceDate);

  console.assert(urgencyPoints === expectedUrgency, `${name}: pontos de urgência incorretos`);
  console.assert(waitingDays === expectedDays, `${name}: dias de espera incorretos`);
  console.assert(score === expectedScore, `${name}: pontuação incorreta`);
}

console.assert(calculateWaitingDays(referenceDate, referenceDate) === 0, 'chegada hoje soma zero dias');
console.assert(calculateWaitingDays('2026-12-05', referenceDate) === 0, 'chegada futura soma zero dias');

const older = { material: { id: 'MAT-003', arrivalDate: '2026-11-22' }, score: 56 };
const newer = { material: { id: 'MAT-001', arrivalDate: '2026-11-23' }, score: 56 };
const smallerId = { material: { id: 'MAT-002', arrivalDate: '2026-11-22' }, score: 56 };

console.assert(comparePriority(older, newer) < 0, 'o material mais antigo tem prioridade no empate');
console.assert(comparePriority(smallerId, older) < 0, 'o menor ID tem prioridade com a mesma data');
console.assert(comparePriority({ ...newer, score: 57 }, older) < 0, 'a pontuação tem precedência');
console.assert(comparePriority(older, older) === 0, 'itens equivalentes empatam');
