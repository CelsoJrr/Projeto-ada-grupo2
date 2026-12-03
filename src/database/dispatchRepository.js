// Histórico de expedições e gravação de uma expedição no banco.
// Só grava e lê: a escolha do material e do veículo fica nos serviços.
const pool = require('./pool');

// Converte uma linha do banco para a Expedição do contrato.
// dispatched_at vem como Date do pg; toISOString() deixa no formato '2026-11-28T10:00:00.000Z'.
function toDispatch(row) {
  return {
    id: row.id,
    materialId: row.material_id,
    vehicleId: row.vehicle_id,
    dispatchedAt: row.dispatched_at.toISOString(),
  };
}

// Histórico com o nome do material, mais recente primeiro
async function listDispatches() {
  const { rows } = await pool.query(`
    SELECT d.id, d.material_id, m.name AS material_name, d.vehicle_id, d.dispatched_at
    FROM dispatches d
    JOIN materials m ON m.id = d.material_id
    ORDER BY d.dispatched_at DESC, d.id DESC`);
  return rows.map((row) => ({
    id: row.id,
    materialId: row.material_id,
    materialName: row.material_name,
    vehicleId: row.vehicle_id,
    dispatchedAt: row.dispatched_at.toISOString(),
  }));
}

// Erro de quando o material não está pendente ou o veículo não está disponível
function notEligibleError() {
  const error = new Error('Material não está pendente ou veículo não está disponível');
  error.code = 'NOT_ELIGIBLE';
  return error;
}

// Expede o material no veículo em uma única transação (RN08-10):
// ou muda os dois estados e grava o histórico, ou não muda nada.
async function saveDispatch(materialId, vehicleId) {
  // A transação precisa de uma conexão só, por isso pool.connect() e não pool.query()
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // O WHERE com o estado garante que só muda se ainda estiver elegível
    const material = await client.query(
      "UPDATE materials SET status = 'dispatched' WHERE id = $1 AND status = 'pending'",
      [materialId]
    );
    const vehicle = await client.query(
      "UPDATE vehicles SET status = 'busy' WHERE id = $1 AND status = 'available'",
      [vehicleId]
    );

    // rowCount 0 = nenhuma linha mudou (já expedido, ocupado ou ID inexistente)
    if (material.rowCount === 0 || vehicle.rowCount === 0) {
      throw notEligibleError();
    }

    const { rows } = await client.query(
      'INSERT INTO dispatches (material_id, vehicle_id) VALUES ($1, $2) RETURNING *',
      [materialId, vehicleId]
    );
    await client.query('COMMIT');
    return toDispatch(rows[0]);
  } catch (error) {
    // Desfaz tudo o que foi feito nesta transação
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { listDispatches, saveDispatch };
