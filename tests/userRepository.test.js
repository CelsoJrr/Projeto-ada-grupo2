// Precisa do PostgreSQL rodando e do .env configurado. Recarrega o seed.sql antes.
// Sem .env (PGDATABASE vazio), o teste é pulado, como nos outros testes do banco.
require('dotenv').config({ quiet: true });
if (!process.env.PGDATABASE) {
  process.exit(0);
}

const pool = require('../src/database/pool');
const { resetDatabase } = require('../src/database/setup');
const { findUserByLogin } = require('../src/database/userRepository');

async function run() {
  await resetDatabase();

  const admin = await findUserByLogin('admin@flowstock.com.br', 'admin');
  console.assert(admin && admin.role === 'admin', 'admin entra com a senha certa');
  console.assert(admin && !('password_hash' in admin), 'o hash da senha não sai do banco');

  const carla = await findUserByLogin('  Carla.Lima@flowstock.com.br ', '123456');
  console.assert(carla && carla.name === 'Carla Lima', 'email sem diferenciar maiúsculas e espaços');

  console.assert(await findUserByLogin('admin@flowstock.com.br', 'errada') === null, 'senha errada devolve null');
  console.assert(await findUserByLogin('ninguem@flowstock.com.br', 'admin') === null, 'email inexistente devolve null');
}

run()
  .catch((error) => console.assert(false, error.message))
  .finally(() => pool.end());
