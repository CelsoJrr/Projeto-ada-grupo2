// FlowStock · interface (Integrante 5)
// Só consome a API: não acessa o banco e não recalcula prioridade nem compatibilidade.
// Contrato das rotas: issue #2.

// TEMPORÁRIO (#17): usa o JSON simulado ao abrir o arquivo direto (file://) ou com ?mock na URL.
// Na #18 esta constante passa a ser sempre false (e o mockApi.js sai do index.html).
const USE_MOCK = window.location.protocol === 'file:' || new URLSearchParams(window.location.search).has('mock');

// ---------------------------------------------------------------------------
// Textos e formatação
// ---------------------------------------------------------------------------

const URGENCY_LABELS = { baixa: 'Baixa', media: 'Média', alta: 'Alta', urgente: 'Urgente' };
const MATERIAL_STATUS_LABELS = { pending: 'Pendente', dispatched: 'Expedido' };
const VEHICLE_STATUS_LABELS = { available: 'Disponível', busy: 'Ocupado', maintenance: 'Manutenção' };
const SKIP_REASON_LABELS = { NO_COMPATIBLE_VEHICLE: 'sem veículo compatível' };

// Mensagens próprias para erros em que a pessoa precisa saber o que fazer em seguida.
const ERROR_MESSAGES = {
  API_UNAVAILABLE: 'Não foi possível conectar à API. Verifique se o servidor está rodando e tente de novo.',
  MATERIAL_NOT_PENDING: 'Este material já tinha sido expedido. Nada foi alterado; a tela foi atualizada.',
  VEHICLE_NOT_ELIGIBLE: 'O veículo escolhido deixou de estar disponível. Nada foi alterado; tente expedir de novo.',
  VEHICLE_NOT_BUSY: 'Este veículo já estava livre. A tela foi atualizada.',
};

// Quantos materiais pulados aparecem na mensagem; o resto vira "e mais N".
const MAX_SKIPPED_SHOWN = 3;

const numberFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });
const dateTimeFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

// O banco pode devolver NUMERIC como texto; Number() garante a formatação certa.
function formatWeight(value) {
  return `${numberFormat.format(Number(value))} kg`;
}

function formatVolume(value) {
  return `${numberFormat.format(Number(value))} m³`;
}

// 'YYYY-MM-DD' → 'DD/MM/YYYY' sem passar por Date, para o fuso não trocar o dia.
function formatDate(isoDate) {
  if (typeof isoDate !== 'string') return '–';
  const [year, month, day] = isoDate.slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}

// Garante ponto final: algumas mensagens da API vêm sem ele.
function sentence(text) {
  const trimmed = String(text).trim();
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

// plural(2, 'ocupado', 'ocupados') → '2 ocupados'
function plural(count, singular, pluralForm) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

function formatDateTime(isoDateTime) {
  const date = new Date(isoDateTime);
  return Number.isNaN(date.getTime()) ? '–' : dateTimeFormat.format(date);
}

// ---------------------------------------------------------------------------
// Comunicação com a API
// ---------------------------------------------------------------------------

function createApiError(code, message, status) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  return error;
}

// Faz a chamada e devolve o JSON. Em erro, lança um Error com code e status,
// usando o formato combinado: { error: { code, message } }.
async function request(path, options = {}) {
  let status;
  let body;

  try {
    if (USE_MOCK) {
      ({ status, body } = await window.FlowStockMock.request(path, options));
    } else {
      const response = await fetch(path, { headers: { Accept: 'application/json' }, ...options });
      status = response.status;
      body = await response.json().catch(() => null);
    }
  } catch (networkError) {
    throw createApiError('API_UNAVAILABLE', ERROR_MESSAGES.API_UNAVAILABLE, 0);
  }

  if (status < 200 || status >= 300) {
    const apiError = body && body.error ? body.error : {};
    const code = apiError.code || `HTTP_${status}`;
    const message = ERROR_MESSAGES[code] || apiError.message || `A API respondeu com erro ${status}.`;
    throw createApiError(code, message, status);
  }

  return body;
}

const api = {
  listMaterials: () => request('/api/materials'),
  findMaterial: (id) => request(`/api/materials?id=${encodeURIComponent(id)}`),
  listVehicles: () => request('/api/vehicles'),
  getPriority: () => request('/api/priority'),
  listDispatches: () => request('/api/dispatches'),
  getSummary: () => request('/api/summary'),
  dispatch: () => request('/api/dispatch', { method: 'POST' }),
  releaseVehicle: (id) => request(`/api/vehicles/${encodeURIComponent(id)}/release`, { method: 'POST' }),
};

// ---------------------------------------------------------------------------
// Estado da tela (dados da última leitura da API)
// ---------------------------------------------------------------------------

const state = {
  materials: [],
  materialsById: new Map(), // Busca por código para juntar peso e volume no ranking e no histórico
  vehicles: [],
  dispatches: [],
  priority: null,
  summary: null,
  filter: 'all',
  searchedId: null,
  isDispatching: false,
  summaryAnimated: false, // os números do resumo só sobem do 0 na primeira vez
};

// ---------------------------------------------------------------------------
// Ajudantes de DOM (sempre textContent: dados da API nunca viram HTML)
// ---------------------------------------------------------------------------

function $(selector) {
  return document.querySelector(selector);
}

function el(tag, options = {}, children = []) {
  const node = document.createElement(tag);
  if (options.className) node.className = options.className;
  if (options.text !== undefined) node.textContent = options.text;
  for (const [name, value] of Object.entries(options.attrs || {})) node.setAttribute(name, value);
  for (const child of children) if (child) node.append(child);
  return node;
}

function tag(text, variant) {
  return el('span', { className: variant ? `tag tag--${variant}` : 'tag', text });
}

function urgencyTag(urgency) {
  return tag(URGENCY_LABELS[urgency] || urgency, urgency);
}

function materialStatusTag(status) {
  return tag(MATERIAL_STATUS_LABELS[status] || status, status === 'dispatched' ? 'success' : 'warning');
}

function vehicleStatusTag(status) {
  const variants = { available: 'success', busy: 'info', maintenance: 'danger' };
  return tag(VEHICLE_STATUS_LABELS[status] || status, variants[status]);
}

function cell(content, className) {
  const td = el('td', { className });
  if (content instanceof Node) td.append(content);
  else td.textContent = content;
  return td;
}

// Cada bloco tem [data-state] (carregando, erro, vazio) e [data-content] (os dados).
function setBlockState(blockId, kind, message) {
  const block = document.getElementById(blockId);
  const stateNodes = block.querySelectorAll('[data-state]');
  const contentNodes = block.querySelectorAll('[data-content]');
  const showContent = kind === 'ready';

  block.setAttribute('aria-busy', String(kind === 'loading'));
  contentNodes.forEach((node) => { node.hidden = !showContent; });

  stateNodes.forEach((node) => {
    node.className = kind === 'error' ? 'state state--error' : 'state';
    node.replaceChildren();
    if (kind === 'loading') node.append(el('span', { className: 'spinner', attrs: { 'aria-hidden': 'true' } }), 'Carregando…');
    if (kind === 'error' || kind === 'empty') node.textContent = message;
  });
}

function message(variant, strongText, text, details = []) {
  const box = el('div', { className: `message message--${variant}`, attrs: { role: variant === 'error' ? 'alert' : 'status' } });
  if (strongText) box.append(el('strong', { text: strongText }), ' ');
  box.append(text);
  if (details.length > 0) box.append(el('ul', {}, details.map((item) => el('li', { text: item }))));
  return box;
}

// ---------------------------------------------------------------------------
// Renderização
// ---------------------------------------------------------------------------

// Quem pediu menos movimento no sistema operacional não vê as animações.
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Conta de 0 até o valor em ~0,8 s. format recebe o número e devolve o texto.
function countUp(node, target, format = String) {
  const end = Number(target);
  if (REDUCED_MOTION || !Number.isFinite(end)) {
    node.textContent = format(target);
    return;
  }
  const duration = 800;
  const start = performance.now();
  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - (1 - progress) ** 3; // começa rápido e freia no fim
    const value = progress === 1 ? end : Math.round(end * eased);
    node.textContent = format(value);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function renderSummary() {
  const { summary, vehicles } = state;
  // Só anima na primeira vez que a tela abre; depois de expedir, troca direto.
  const show = state.summaryAnimated
    ? (node, value, format = String) => { node.textContent = format(value); }
    : countUp;
  state.summaryAnimated = true;

  show($('#stat-pending'), summary.pendingCount);
  show($('#stat-dispatched'), summary.dispatchedCount);
  show($('#stat-vehicles'), summary.availableVehicles,
    (n) => (vehicles.length > 0 ? `${n} de ${vehicles.length}` : String(n)));
  show($('#stat-weight'), summary.pendingTotalWeight, formatWeight);
  setBlockState('summary', 'ready');
}

function renderNextMaterial(item) {
  const container = $('#next-material');
  const material = state.materialsById.get(item.id);
  const meta = material
    ? `${item.id} · ${formatWeight(material.weight)} · ${formatVolume(material.volume)}`
    : item.id;

  const row = (label, value, className) => el('div', { className }, [el('dt', { text: label }), el('dd', { text: String(value) })]);

  container.replaceChildren(
    el('p', { className: 'next__name', text: item.name }),
    el('p', { className: 'next__meta', text: meta }),
    el('dl', { className: 'score-box' }, [
      row(`Urgência ${(URGENCY_LABELS[item.urgency] || item.urgency).toLowerCase()}`, item.urgencyPoints),
      row(`${item.waitingDays} ${item.waitingDays === 1 ? 'dia' : 'dias'} × 3`, item.waitingDays * 3),
      row('Pontuação', item.score, 'score-box__total'),
    ]),
  );
}

function renderPriority() {
  const { items, referenceDate } = state.priority;
  $('#reference-date').textContent = formatDate(referenceDate);

  if (items.length === 0) {
    setBlockState('priority', 'empty', 'Nenhum material pendente.');
    updateDispatchButton();
    return;
  }

  renderNextMaterial(items[0]);

  const rows = items.map((item, index) => el('tr', { className: index === 0 ? 'is-highlight' : '', attrs: { 'data-id': item.id } }, [
    cell(`${item.position}º`),
    cell(item.id),
    cell(item.name),
    cell(urgencyTag(item.urgency)),
    cell(String(item.waitingDays), 'num'),
    cell(el('strong', { text: String(item.score) }), 'num'),
  ]));
  $('#priority-body').replaceChildren(...rows);
  setBlockState('priority', 'ready');
  updateDispatchButton();
}

function renderMaterials() {
  const { materials, filter, searchedId } = state;
  const pending = materials.filter((m) => m.status === 'pending').length;
  $('#materials-subtitle').textContent =
    `${plural(materials.length, 'material cadastrado', 'materiais cadastrados')} · ${plural(pending, 'pendente', 'pendentes')} · ${plural(materials.length - pending, 'expedido', 'expedidos')}`;

  const visible = filter === 'all' ? materials : materials.filter((m) => m.status === filter);

  if (visible.length === 0) {
    const emptyText = { all: 'Nenhum material cadastrado.', pending: 'Nenhum material pendente.', dispatched: 'Nenhum material expedido.' };
    setBlockState('materials', 'empty', emptyText[filter]);
    return;
  }

  const rows = visible.map((m) => el('tr', { className: m.id === searchedId ? 'is-highlight' : '' }, [
    cell(m.id),
    cell(m.name),
    cell(formatDate(m.arrivalDate)),
    cell(URGENCY_LABELS[m.urgency] || m.urgency),
    cell(formatWeight(m.weight), 'num'),
    cell(formatVolume(m.volume), 'num'),
    cell(materialStatusTag(m.status)),
  ]));
  $('#materials-body').replaceChildren(...rows);
  setBlockState('materials', 'ready');
}

// Para veículos ocupados, mostra o último material que cada um levou (vem do histórico).
function lastMaterialByVehicle() {
  const result = new Map();
  for (const dispatch of state.dispatches) {
    const current = result.get(dispatch.vehicleId);
    if (!current || dispatch.id > current.id) result.set(dispatch.vehicleId, dispatch);
  }
  return result;
}

function renderVehicles() {
  const { vehicles } = state;
  const count = (status) => vehicles.filter((v) => v.status === status).length;
  $('#vehicles-subtitle').textContent =
    `${plural(count('available'), 'disponível', 'disponíveis')} · ${plural(count('busy'), 'ocupado', 'ocupados')} · ${count('maintenance')} em manutenção`;

  if (vehicles.length === 0) {
    setBlockState('vehicles', 'empty', 'Nenhum veículo cadastrado.');
    return;
  }

  const lastDispatch = lastMaterialByVehicle();
  const notes = { available: 'Pronto para expedir', maintenance: 'Indisponível' };

  const cards = vehicles.map((v) => {
    const last = lastDispatch.get(v.id);
    const note = v.status === 'busy'
      ? (last ? `Levando ${last.materialId}` : 'Em rota')
      : notes[v.status] || '';

    return el('article', { className: `vehicle${v.status === 'available' ? ' is-available' : ''}` }, [
      el('div', { className: 'vehicle__top' }, [el('span', { className: 'vehicle__id', text: v.id }), vehicleStatusTag(v.status)]),
      el('div', { className: 'vehicle__caps' }, [
        el('span', { text: formatWeight(v.maxWeight) }),
        el('span', { text: formatVolume(v.maxVolume) }),
      ]),
      el('p', { className: 'vehicle__note', text: note }),
      v.status === 'busy' ? releaseButton(v.id) : null,
    ].filter(Boolean));
  });
  $('#vehicles-grid').replaceChildren(...cards);
  setBlockState('vehicles', 'ready');
}

function renderHistory() {
  // Mais recente primeiro. sort() em uma cópia para não mexer no estado.
  const dispatches = [...state.dispatches].sort((a, b) => b.id - a.id);

  if (dispatches.length === 0) {
    setBlockState('history', 'empty', 'Nenhuma expedição registrada.');
    return;
  }

  const rows = dispatches.map((d) => {
    const material = state.materialsById.get(d.materialId);
    const size = material ? `${formatWeight(material.weight)} · ${formatVolume(material.volume)}` : '–';

    return el('tr', {}, [
      cell(el('strong', { text: `#${d.id}` })),
      cell(formatDateTime(d.dispatchedAt)),
      cell(el('span', {}, [
        el('strong', { text: d.materialName || (material && material.name) || d.materialId }),
        el('span', { className: 'cell-sub', text: d.materialId }),
      ])),
      cell(size),
      cell(tag(d.vehicleId, 'info')),
    ]);
  });
  $('#history-body').replaceChildren(...rows);
  setBlockState('history', 'ready');
}

function updateDispatchButton() {
  const button = $('#dispatch-button');
  const hasPending = Boolean(state.priority && state.priority.items.length > 0);
  button.disabled = state.isDispatching || !hasPending;
  button.textContent = state.isDispatching ? 'Expedindo…' : 'Expedir agora';
}

// ---------------------------------------------------------------------------
// Carregamento
// ---------------------------------------------------------------------------

// Busca tudo em paralelo. Cada bloco mostra o próprio erro sem derrubar os outros.
async function loadAll() {
  ['summary', 'priority', 'materials', 'vehicles', 'history'].forEach((id) => setBlockState(id, 'loading'));
  $('#api-alert').hidden = true;

  const [materials, vehicles, priority, dispatches, summary] = await Promise.allSettled([
    api.listMaterials(),
    api.listVehicles(),
    api.getPriority(),
    api.listDispatches(),
    api.getSummary(),
  ]);

  // Guarda primeiro, renderiza depois: alguns blocos usam dados de outros.
  if (materials.status === 'fulfilled') {
    state.materials = materials.value;
    state.materialsById = new Map(materials.value.map((m) => [m.id, m]));
  }
  if (vehicles.status === 'fulfilled') state.vehicles = vehicles.value;
  if (dispatches.status === 'fulfilled') state.dispatches = dispatches.value;
  if (priority.status === 'fulfilled') state.priority = priority.value;
  if (summary.status === 'fulfilled') state.summary = summary.value;

  const blocks = [
    [materials, 'materials', renderMaterials],
    [vehicles, 'vehicles', renderVehicles],
    [priority, 'priority', renderPriority],
    [dispatches, 'history', renderHistory],
    [summary, 'summary', renderSummary],
  ];

  for (const [result, blockId, render] of blocks) {
    if (result.status === 'fulfilled') render();
    // Sem conexão, o aviso do topo explica; cada bloco só mostra um texto curto.
    else if (result.reason.code === 'API_UNAVAILABLE') setBlockState(blockId, 'error', 'Sem conexão com a API.');
    else setBlockState(blockId, 'error', result.reason.message);
  }

  const results = blocks.map(([result]) => result);
  if (results.some((r) => r.status === 'rejected' && r.reason.code === 'API_UNAVAILABLE')) {
    showApiAlert();
  }
  if (priority.status === 'rejected') {
    state.priority = null;
    updateDispatchButton();
  }
}

function showApiAlert() {
  const alert = $('#api-alert');
  const retry = el('button', { className: 'button', text: 'Tentar de novo', attrs: { type: 'button' } });
  retry.style.marginLeft = '12px';
  retry.addEventListener('click', loadAll);
  alert.replaceChildren(ERROR_MESSAGES.API_UNAVAILABLE, retry);
  alert.hidden = false;
}

// ---------------------------------------------------------------------------
// Ações
// ---------------------------------------------------------------------------

// Mostra só os primeiros pulados, para a mensagem não ficar enorme.
function skippedDetails(skipped = []) {
  const details = skipped.slice(0, MAX_SKIPPED_SHOWN).map((item) => {
    const material = state.materialsById.get(item.id);
    const name = material ? `${material.name} (${item.id})` : item.id;
    return `${name}: ${SKIP_REASON_LABELS[item.reason] || item.reason}, continua pendente.`;
  });
  const rest = skipped.length - MAX_SKIPPED_SHOWN;
  if (rest > 0) details.push(`E mais ${plural(rest, 'material', 'materiais')} sem veículo compatível.`);
  return details;
}

// Botão "Entrega concluída" dos veículos ocupados
function releaseButton(vehicleId) {
  const button = el('button', { className: 'button vehicle__release', text: 'Entrega concluída', attrs: { type: 'button' } });
  button.addEventListener('click', () => handleRelease(vehicleId, button));
  return button;
}

async function handleRelease(vehicleId, button) {
  button.disabled = true;
  const result = $('#vehicles-result');
  result.replaceChildren();
  let feedback;

  try {
    await api.releaseVehicle(vehicleId);
    feedback = message('success', `${vehicleId} livre:`, 'entrega concluída, o veículo já pode levar outro material.');
  } catch (error) {
    feedback = message('error', 'Erro ao liberar:', sentence(error.message));
  }

  await loadAll();
  result.replaceChildren(feedback);
}

// Linha do material expedido desliza para a direita e some (~0,5 s).
// Espera a animação acabar antes de recarregar a tabela.
function slideOutRow(materialId) {
  const row = document.querySelector(`#priority-body tr[data-id="${materialId}"]`);
  if (!row || REDUCED_MOTION) return Promise.resolve();
  row.classList.add('is-leaving');
  return new Promise((resolve) => setTimeout(resolve, 500));
}

// Aviso verde no canto da tela que some sozinho depois de 3 s.
function showToast(text) {
  const toast = el('div', { className: 'toast', text: `✓ ${text}`, attrs: { role: 'status' } });
  document.body.append(toast);
  setTimeout(() => toast.classList.add('is-hiding'), 3000);
  setTimeout(() => toast.remove(), 3400);
}

async function handleDispatch() {
  if (state.isDispatching) return; // Evita dois cliques seguidos virarem duas expedições
  state.isDispatching = true;
  updateDispatchButton();

  // Tira a mensagem anterior para ninguém confundir com o resultado desta expedição.
  const result = $('#dispatch-result');
  result.replaceChildren();
  let feedback;

  try {
    const body = await api.dispatch();
    const details = skippedDetails(body.skipped);

    if (body.dispatched) {
      feedback = message(
        'success',
        `${body.material.name} (${body.material.id})`,
        `expedido no veículo ${body.vehicle.id}. Ranking atualizado.`,
        details,
      );
      await slideOutRow(body.material.id);
      showToast(`Expedido no veículo ${body.vehicle.id}`);
    } else {
      const noVehicleFree = state.summary && state.summary.availableVehicles === 0;
      feedback = noVehicleFree
        ? message('error', 'Nenhum veículo livre:', 'todos estão ocupados ou em manutenção. Conclua uma entrega na tela de Veículos. Nada foi alterado.')
        : message('error', 'Nenhum viável:', `${sentence(body.message)} Nada foi alterado.`, details);
    }
  } catch (error) {
    feedback = message('error', 'Erro na expedição:', sentence(error.message));
  } finally {
    state.isDispatching = false;
  }

  await loadAll();
  result.replaceChildren(feedback);
}

async function handleSearch(event) {
  event.preventDefault();
  const input = $('#search-input');
  const id = input.value.trim().toUpperCase();
  const result = $('#search-result');

  if (id === '') {
    state.searchedId = null;
    result.replaceChildren(message('warning', '', 'Digite um código, por exemplo MAT-001.'));
    renderMaterials();
    input.focus();
    return;
  }

  input.value = id;
  result.replaceChildren(el('p', { className: 'state' }, [
    el('span', { className: 'spinner', attrs: { 'aria-hidden': 'true' } }), 'Buscando…',
  ]));

  try {
    const body = await api.findMaterial(id);
    // O contrato não fixa se ?id= devolve objeto ou lista com um item; aceitamos os dois.
    const material = Array.isArray(body) ? body[0] : body;
    if (!material) throw createApiError('MATERIAL_NOT_FOUND', `Material ${id} não encontrado`, 404);

    state.searchedId = material.id;
    result.replaceChildren(renderSearchCard(material));
  } catch (error) {
    state.searchedId = null;
    const variant = error.code === 'MATERIAL_NOT_FOUND' ? 'warning' : 'error';
    result.replaceChildren(message(variant, '', sentence(error.message)));
  }

  if (state.materials.length > 0) renderMaterials();
}

function renderSearchCard(material) {
  const item = (label, value) => el('div', {}, [el('dt', { text: label }), el('dd', { text: value })]);

  return el('article', { className: 'search-card', attrs: { 'aria-label': 'Resultado da busca' } }, [
    el('div', { className: 'search-card__main' }, [
      el('span', { className: 'eyebrow', text: 'Resultado da busca' }),
      el('p', { className: 'search-card__name', text: material.name }),
      el('p', { className: 'muted small', text: `${material.id} · chegou em ${formatDate(material.arrivalDate)}` }),
    ]),
    el('dl', {}, [
      item('Urgência', URGENCY_LABELS[material.urgency] || material.urgency),
      item('Peso', formatWeight(material.weight)),
      item('Volume', formatVolume(material.volume)),
      item('Status', MATERIAL_STATUS_LABELS[material.status] || material.status),
    ]),
    tag('Map.get() · O(1)', 'info'),
  ]);
}

function handleFilter(event) {
  const button = event.target.closest('[data-filter]');
  if (!button) return;

  state.filter = button.dataset.filter;
  document.querySelectorAll('[data-filter]').forEach((chip) => {
    const active = chip === button;
    chip.classList.toggle('is-active', active);
    chip.setAttribute('aria-pressed', String(active));
  });
  if (state.materials.length > 0) renderMaterials();
}

// ---------------------------------------------------------------------------
// Navegação entre telas pelo hash da URL
// ---------------------------------------------------------------------------

const VIEWS = ['painel', 'materiais', 'veiculos', 'historico'];

function showView() {
  const requested = window.location.hash.slice(1);
  const current = VIEWS.includes(requested) ? requested : 'painel';

  document.querySelectorAll('[data-view]').forEach((view) => {
    view.hidden = view.dataset.view !== current;
  });
  document.querySelectorAll('[data-view-link]').forEach((link) => {
    const active = link.dataset.viewLink === current;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

// ---------------------------------------------------------------------------
// Início
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Usuário logado (guardado pela tela de login no sessionStorage)
// ---------------------------------------------------------------------------

const USER_KEY = 'flowstock-user';
const ROLE_LABELS = { admin: 'Admin', operadora: 'Operadora' };

// Sem usuário guardado, volta para a tela de login. Devolve o usuário ou null.
function requireUser() {
  let user = null;
  try {
    user = JSON.parse(sessionStorage.getItem(USER_KEY));
  } catch (error) {
    user = null;
  }
  if (!user || !user.name) {
    window.location.replace(`login.html${window.location.search}`);
    return null;
  }
  return user;
}

function renderUser(user) {
  $('#user-name').textContent = user.name;
  $('#user-role').textContent = ROLE_LABELS[user.role] || user.role;
  $('#user-initial').textContent = user.name.charAt(0).toUpperCase();
}

function handleLogout() {
  sessionStorage.removeItem(USER_KEY);
  window.location.replace(`login.html${window.location.search}`);
}

function init() {
  const user = requireUser();
  if (!user) return;
  renderUser(user);
  $('#logout-button').addEventListener('click', handleLogout);

  $('#mock-badge').hidden = !USE_MOCK;
  $('#dispatch-button').addEventListener('click', handleDispatch);
  $('#search-form').addEventListener('submit', handleSearch);
  document.querySelector('.filters').addEventListener('click', handleFilter);
  window.addEventListener('hashchange', showView);

  showView();
  loadAll();
}

document.addEventListener('DOMContentLoaded', init);
