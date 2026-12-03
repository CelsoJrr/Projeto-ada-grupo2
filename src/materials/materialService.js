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

// Cria o serviço de materiais em cima de um repositório (mock ou banco).
// O repositório precisa ter listMaterials() assíncrona, como combinado na #2.
function createMaterialService(repository) {
  // Índice em memória: chave = id do material, valor = o material.
  // Por que Map e não array com find? O find percorre o array item a item
  // até achar o ID (O(n)); o Map.get vai direto pela chave (O(1) em média).
  // Os IDs são únicos, então servem de chave sem perder nenhum material.
  let index = new Map();

  // Busca os materiais no repositório e reconstrói o índice do zero.
  // Deve ser chamada de novo depois de cada expedição, porque o banco
  // continua sendo a fonte da verdade.
  async function load() {
    const materials = await repository.listMaterials();
    const newIndex = new Map();
    const rejected = [];

    for (const material of materials) {
      if (!isValidMaterial(material)) {
        rejected.push({ id: material ? material.id : undefined, reason: 'INVALID_MATERIAL' });
      } else if (newIndex.has(material.id)) {
        // O primeiro material com o ID fica; os repetidos ficam de fora.
        rejected.push({ id: material.id, reason: 'DUPLICATE_ID' });
      } else {
        newIndex.set(material.id, material);
      }
    }

    // Troca o índice só no fim: se o repositório falhar, o índice antigo continua valendo.
    index = newIndex;
    return { total: index.size, rejected };
  }

  // Devolve cópias para que quem chama não altere o índice sem querer.
  function listMaterials() {
    return Array.from(index.values(), (material) => ({ ...material }));
  }

  function getMaterial(id) {
    const material = index.get(id);
    return material ? { ...material } : null;
  }

  return { load, listMaterials, getMaterial };
}

module.exports = { isValidMaterial, createMaterialService };
