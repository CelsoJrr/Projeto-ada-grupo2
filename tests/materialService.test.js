require('./fixtures/catalogConstants');
const { isValidMaterial } = require('../src/materials/materialService');
const { listMaterials, getMaterial } = require('../src/materials/mockMaterials');

const valid = {
  id: 'MAT-001', name: 'Rolamento', arrivalDate: '2026-11-22', urgency: 'media',
  weight: 120, volume: 0.5, status: 'pending',
};

console.assert(isValidMaterial(valid), 'material válido passa');
console.assert(!isValidMaterial(null), 'material ausente é rejeitado');

for (const field of Object.keys(valid)) {
  const incomplete = { ...valid };
  delete incomplete[field];
  console.assert(!isValidMaterial(incomplete), `material sem ${field} é rejeitado`);
}

const invalidChanges = [
  { weight: 0 }, { weight: -1 }, { weight: '120' }, { weight: Infinity },
  { volume: 0 }, { volume: -0.5 },
  { status: 'cancelled' }, { urgency: 'média' },
  { id: '  ' }, { name: '' },
  { arrivalDate: '22/11/2026' }, { arrivalDate: '2026-02-30' }, { arrivalDate: '2026-13-01' },
];

for (const change of invalidChanges) {
  console.assert(!isValidMaterial({ ...valid, ...change }), `deveria rejeitar ${JSON.stringify(change)}`);
}

async function testMock() {
  const materials = await listMaterials();
  console.assert(materials.length === 6, 'o mock tem os 6 materiais da #2');
  console.assert(materials.every(isValidMaterial), 'todos os materiais do mock são válidos');

  materials[0].name = 'alterado';
  materials.pop();
  const again = await listMaterials();
  console.assert(again.length === 6 && again[0].name === 'Rolamento', 'listMaterials devolve cópias');

  const one = await getMaterial('MAT-002');
  console.assert(one.name === 'Componente mecânico', 'getMaterial encontra pelo ID');
  one.name = 'alterado';
  console.assert((await getMaterial('MAT-002')).name === 'Componente mecânico', 'getMaterial devolve cópia');
  console.assert((await getMaterial('MAT-999')) === null, 'ID inexistente devolve null');
}

testMock();
