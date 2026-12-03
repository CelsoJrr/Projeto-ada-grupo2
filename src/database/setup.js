// Cria as tabelas e carrega os dados sem precisar do pgAdmin.
// Uso: node src/database/setup.js         (dados da issue #2)
//      node src/database/setup.js --demo  (mais os dados extras da apresentação)
// O banco "flowstock" precisa existir.
const fs = require('fs');
const path = require('path');
const pool = require('./pool');

const DATABASE_DIR = path.join(__dirname, '..', '..', 'database');

async function runFile(fileName) {
  const sql = fs.readFileSync(path.join(DATABASE_DIR, fileName), 'utf8');
  await pool.query(sql);
}

// Apaga tudo e recarrega os dados da issue #2 (usado também pelos testes)
async function resetDatabase() {
  await runFile('schema.sql');
  await runFile('seed.sql');
}

async function setup() {
  try {
    await resetDatabase();
    if (process.argv.includes('--demo')) {
      await runFile('seed-demo.sql');
    }
    console.log('Banco pronto');
  } catch (error) {
    console.error('Erro ao preparar o banco:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

// Só executa quando chamado direto, assim os testes podem importar resetDatabase
if (require.main === module) {
  setup();
}

module.exports = { resetDatabase };
