// Consulta de usuários para a tela de login.
// A senha é conferida dentro do PostgreSQL: crypt(senha digitada, hash salvo) precisa dar o mesmo hash.
// Assim a senha nunca é comparada em texto puro e o hash nunca sai do banco.
const pool = require('./pool');

// Devolve { id, name, email, role } se email e senha baterem; senão, null.
// O email é comparado sem diferenciar maiúsculas.
async function findUserByLogin(email, password) {
  const { rows } = await pool.query(
    `SELECT id, name, email, role
       FROM users
      WHERE email = lower($1)
        AND password_hash = crypt($2, password_hash)`,
    [email.trim(), password],
  );
  return rows[0] || null;
}

module.exports = { findUserByLogin };
