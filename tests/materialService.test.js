const { isValidMaterial, createMaterialService } = require('../src/materials/materialService');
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

// Repositório de teste: devolve o que estiver em `items` no momento da chamada.
function createFakeRepository(items) {
  return {
    items,
    async listMaterials() {
      return this.items.map((material) => ({ ...material }));
    },
  };
}

async function testService() {
  // Com o mock da #2: os 6 materiais são válidos.
  const service = createMaterialService({ listMaterials });
  const result = await service.load();
  console.assert(result.total === 6 && result.rejected.length === 0, 'load indexa os 6 materiais do mock');
  console.assert(service.listMaterials().length === 6, 'listar retorna todos os materiais válidos');
  console.assert(service.getMaterial('MAT-003').name === 'Peça de reposição', 'getMaterial com ID existente retorna o objeto certo');
  console.assert(service.getMaterial('MAT-999') === null, 'getMaterial com ID inexistente retorna null');

  const copy = service.getMaterial('MAT-003');
  copy.name = 'alterado';
  service.listMaterials()[0].name = 'alterado';
  console.assert(service.getMaterial('MAT-003').name === 'Peça de reposição', 'getMaterial devolve cópia');
  console.assert(service.listMaterials()[0].name === 'Rolamento', 'listMaterials devolve cópias');

  // Antes do load o índice está vazio.
  const empty = createMaterialService({ listMaterials });
  console.assert(empty.listMaterials().length === 0 && empty.getMaterial('MAT-001') === null, 'índice começa vazio');

  // ID duplicado e material inválido ficam de fora.
  const repository = createFakeRepository([
    valid,
    { ...valid, name: 'Outro com o mesmo ID' },
    { ...valid, id: 'MAT-002', weight: -5 },
    null,
  ]);
  const withProblems = createMaterialService(repository);
  const report = await withProblems.load();
  console.assert(report.total === 1, 'só o material válido e único entra no índice');
  console.assert(withProblems.getMaterial('MAT-001').name === 'Rolamento', 'o primeiro com o ID repetido é mantido');
  console.assert(
    report.rejected.length === 3
      && report.rejected[0].id === 'MAT-001' && report.rejected[0].reason === 'DUPLICATE_ID'
      && report.rejected[1].id === 'MAT-002' && report.rejected[1].reason === 'INVALID_MATERIAL'
      && report.rejected[2].id === undefined && report.rejected[2].reason === 'INVALID_MATERIAL',
    'ID duplicado e inválidos aparecem nos rejeitados',
  );
  console.assert(withProblems.getMaterial('MAT-002') === null, 'material inválido não entra no índice');

  // Chamar load de novo reflete as mudanças do repositório.
  repository.items = [
    { ...valid, status: 'dispatched' },
    { ...valid, id: 'MAT-010', name: 'Novo material' },
  ];
  const reloaded = await withProblems.load();
  console.assert(reloaded.total === 2 && reloaded.rejected.length === 0, 'novo load reconstrói o índice');
  console.assert(withProblems.getMaterial('MAT-001').status === 'dispatched', 'novo load reflete a mudança de status');
  console.assert(withProblems.getMaterial('MAT-010').name === 'Novo material', 'novo load inclui material novo');

  // Se o repositório falhar, o índice anterior continua valendo.
  const failing = createMaterialService({
    async listMaterials() { throw new Error('banco fora do ar'); },
  });
  let failed = false;
  try {
    await failing.load();
  } catch (error) {
    failed = error.message === 'banco fora do ar';
  }
  console.assert(failed, 'erro do repositório chega a quem chamou load');
  repository.listMaterials = async () => { throw new Error('banco fora do ar'); };
  try { await withProblems.load(); } catch (error) { /* esperado */ }
  console.assert(withProblems.listMaterials().length === 2, 'falha no load mantém o índice anterior');
}

async function runTests() {
  await testMock();
  await testService();
}

runTests();
