// FlowStock · tela de login
// Envia email e senha para POST /api/login. Se der certo, guarda o usuário
// no sessionStorage (some ao fechar o navegador) e abre o painel.

const USER_KEY = 'flowstock-user';
const USE_MOCK = window.location.protocol === 'file:' || new URLSearchParams(window.location.search).has('mock');

const LOGIN_MESSAGES = {
  INVALID_LOGIN_DATA: 'Preencha o email e a senha.',
  INVALID_CREDENTIALS: 'Email ou senha incorretos.',
  API_UNAVAILABLE: 'Não foi possível conectar à API. Verifique se o servidor está rodando.',
};

// Faz o POST e devolve { status, body }, pela API real ou pelo JSON simulado.
async function postLogin(email, password) {
  const options = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ email, password }),
  };

  if (USE_MOCK) return window.FlowStockMock.request('/api/login', options);

  const response = await fetch('/api/login', options);
  return { status: response.status, body: await response.json().catch(() => null) };
}

function showError(code) {
  const box = document.querySelector('#login-error');
  box.textContent = LOGIN_MESSAGES[code] || 'Não foi possível entrar. Tente de novo.';
  box.hidden = false;
}

async function handleLogin(event) {
  event.preventDefault();
  const email = document.querySelector('#login-email').value.trim();
  const password = document.querySelector('#login-password').value;
  const button = document.querySelector('#login-button');

  document.querySelector('#login-error').hidden = true;
  if (!email || !password) {
    showError('INVALID_LOGIN_DATA');
    return;
  }

  button.disabled = true;
  button.textContent = 'Entrando…';
  try {
    const { status, body } = await postLogin(email, password);
    if (status === 200) {
      sessionStorage.setItem(USER_KEY, JSON.stringify(body));
      window.location.replace(`./${window.location.search}`); // mantém o ?mock, se tiver
      return;
    }
    showError(body && body.error ? body.error.code : null);
  } catch (networkError) {
    showError('API_UNAVAILABLE');
  }
  button.disabled = false;
  button.textContent = 'Entrar';
}

function init() {
  // Quem já entrou vai direto para o painel
  if (sessionStorage.getItem(USER_KEY)) {
    window.location.replace(`./${window.location.search}`);
    return;
  }
  document.querySelector('#login-form').addEventListener('submit', handleLogin);
  document.querySelector('#login-email').focus();
}

document.addEventListener('DOMContentLoaded', init);
