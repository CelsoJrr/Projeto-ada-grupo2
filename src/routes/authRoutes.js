const express = require('express');

// Rota de login. Só confere email e senha no repositório de usuários.
// Não cria sessão nem token: a tela guarda o usuário no navegador (projeto acadêmico).
function createAuthRoutes({ userRepository }) {
  const router = express.Router();

  // POST /login com { email, password }
  router.post('/login', async (req, res) => {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return res.status(400).json({
        error: { code: 'INVALID_LOGIN_DATA', message: 'Informe o email e a senha' },
      });
    }

    const user = await userRepository.findUserByLogin(email, password);
    if (!user) {
      // Mesma mensagem para email ou senha errados: não revela qual dos dois existe.
      return res.status(401).json({
        error: { code: 'INVALID_CREDENTIALS', message: 'Email ou senha incorretos' },
      });
    }

    return res.json(user);
  });

  return router;
}

module.exports = createAuthRoutes;
