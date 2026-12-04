// Sobe um servidor só com a rota de login, usando um repositório de usuários falso.
const express = require('express');
const createAuthRoutes = require('../src/routes/authRoutes');

const fakeUserRepository = {
  async findUserByLogin(email, password) {
    if (email.trim().toLowerCase() === 'carla.lima@flowstock.com.br' && password === '123456') {
      return { id: 2, name: 'Carla Lima', email: 'carla.lima@flowstock.com.br', role: 'operadora' };
    }
    return null;
  },
};

async function run() {
  const app = express();
  app.use(express.json());
  app.use('/api', createAuthRoutes({ userRepository: fakeUserRepository }));
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));

  async function login(body) {
    const response = await fetch(`http://localhost:${server.address().port}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  }

  try {
    const ok = await login({ email: 'carla.lima@flowstock.com.br', password: '123456' });
    console.assert(ok.status === 200 && ok.body.name === 'Carla Lima', 'login certo devolve o usuário');
    console.assert(!('password' in ok.body) && !('passwordHash' in ok.body), 'a resposta não traz senha');

    const wrong = await login({ email: 'carla.lima@flowstock.com.br', password: 'errada' });
    console.assert(wrong.status === 401 && wrong.body.error.code === 'INVALID_CREDENTIALS', 'senha errada dá 401');

    const empty = await login({ email: '', password: '' });
    console.assert(empty.status === 400 && empty.body.error.code === 'INVALID_LOGIN_DATA', 'campos vazios dão 400');

    const missing = await login({});
    console.assert(missing.status === 400, 'sem corpo dá 400');
  } finally {
    server.close();
  }
}

run();
