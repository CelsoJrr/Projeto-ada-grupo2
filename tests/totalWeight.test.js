const { calculateTotalWeight } = require('../src/priority/totalWeight');
const { materials } = require('./fixtures/priorityMaterials');

const pending = materials[0];
const dispatched = materials[5];

console.assert(calculateTotalWeight([]) === 0, 'a soma de uma lista vazia é zero');
console.assert(calculateTotalWeight([pending]) === pending.weight, 'a soma de um pendente é seu peso');
console.assert(calculateTotalWeight([dispatched, pending]) === pending.weight, 'o peso do expedido é ignorado');
console.assert(calculateTotalWeight([dispatched]) === 0, 'uma lista só de expedidos soma zero');
console.assert(calculateTotalWeight(materials) === 18480, 'os materiais pendentes da issue #2 somam 18.480 kg');
