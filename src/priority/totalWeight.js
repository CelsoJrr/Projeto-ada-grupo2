function calculateTotalWeight(materials, index = 0) {
  // Caso base: não restam materiais para somar.
  if (index === materials.length) return 0;

  const material = materials[index];
  const weight = material.status === 'pending' ? material.weight : 0;

  // Cada chamada visita um material: O(n) em tempo e O(n) na pilha de chamadas.
  return weight + calculateTotalWeight(materials, index + 1);
}

module.exports = { calculateTotalWeight };
