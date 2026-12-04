// Consultas de leitura de materiais e veículos.
// Só busca e converte dados: regras de prioridade e compatibilidade ficam nos serviços.
const pool = require('./pool');

// to_char devolve a data como texto 'YYYY-MM-DD', sem conversão de fuso horário
const MATERIAL_COLUMNS = `
  id, name, to_char(arrival_date, 'YYYY-MM-DD') AS arrival_date,
  urgency, weight, volume, status`;

// Converte uma linha do banco (snake_case) para o Material do contrato.
// O pg devolve NUMERIC como texto, por isso o Number().
function toMaterial(row) {
  return {
    id: row.id,
    name: row.name,
    arrivalDate: row.arrival_date,
    urgency: row.urgency,
    weight: Number(row.weight),
    volume: Number(row.volume),
    status: row.status,
  };
}

// Converte uma linha do banco para o Veículo do contrato
function toVehicle(row) {
  return {
    id: row.id,
    maxWeight: Number(row.max_weight),
    maxVolume: Number(row.max_volume),
    status: row.status,
  };
}

async function listMaterials() {
  const { rows } = await pool.query(`SELECT ${MATERIAL_COLUMNS} FROM materials ORDER BY id`);
  return rows.map(toMaterial);
}

// Busca um material pelo código. Retorna null se não existir.
async function getMaterial(id) {
  const { rows } = await pool.query(`SELECT ${MATERIAL_COLUMNS} FROM materials WHERE id = $1`, [id]);
  return rows.length > 0 ? toMaterial(rows[0]) : null;
}

// Ordenado por código: a escolha do veículo usa o menor ID (RN06-07)
async function listVehicles() {
  const { rows } = await pool.query(
    'SELECT id, max_weight, max_volume, status FROM vehicles ORDER BY id'
  );
  return rows.map(toVehicle);
}

// Entrega concluída: o veículo ocupado volta a ficar disponível.
// Só muda se estiver ocupado (busy). Retorna o veículo atualizado, ou null se não mudou nada.
async function releaseVehicle(id) {
  const { rows } = await pool.query(
    `UPDATE vehicles SET status = 'available'
     WHERE id = $1 AND status = 'busy'
     RETURNING id, max_weight, max_volume, status`,
    [id]
  );
  return rows.length > 0 ? toVehicle(rows[0]) : null;
}

module.exports = { listMaterials, getMaterial, listVehicles, releaseVehicle };
