// TEMPORÁRIO (#17): imita a API enquanto o servidor da #3 não está na main.
// Usa os dados combinados na issue #2 (data de referência 2026-12-04).
// Não calcula prioridade nem compatibilidade: as respostas da expedição seguem
// a sequência esperada que está na #2. Apagar este arquivo na #18.
//
// Como usar: abrir o index.html direto no navegador (file://) ou acrescentar ?mock na URL.
// Para testar a API fora do ar: ?mock=offline

(function () {
  const REFERENCE_DATE = '2026-12-04';

  const materials = [
    { id: 'MAT-001', name: 'Rolamento', arrivalDate: '2026-11-22', urgency: 'media', weight: 120, volume: 0.5, status: 'pending' },
    { id: 'MAT-002', name: 'Componente mecânico', arrivalDate: '2026-12-02', urgency: 'urgente', weight: 800, volume: 3, status: 'pending' },
    { id: 'MAT-003', name: 'Peça de reposição', arrivalDate: '2026-11-29', urgency: 'alta', weight: 60, volume: 0.3, status: 'pending' },
    { id: 'MAT-004', name: 'Equipamento', arrivalDate: '2026-11-26', urgency: 'baixa', weight: 2500, volume: 12, status: 'pending' },
    { id: 'MAT-005', name: 'Prensa hidráulica', arrivalDate: '2026-11-20', urgency: 'alta', weight: 15000, volume: 20, status: 'pending' },
    { id: 'MAT-006', name: 'Painel elétrico', arrivalDate: '2026-11-25', urgency: 'media', weight: 300, volume: 2, status: 'dispatched' },
  ];

  const vehicles = [
    { id: 'VEI-001', maxWeight: 1000, maxVolume: 4, status: 'available' },
    { id: 'VEI-002', maxWeight: 3000, maxVolume: 15, status: 'available' },
    { id: 'VEI-003', maxWeight: 10000, maxVolume: 30, status: 'maintenance' },
    { id: 'VEI-004', maxWeight: 5000, maxVolume: 20, status: 'busy' },
    { id: 'VEI-005', maxWeight: 3000, maxVolume: 6, status: 'available' },
  ];

  const dispatches = [
    { id: 1, materialId: 'MAT-006', materialName: 'Painel elétrico', vehicleId: 'VEI-004', dispatchedAt: '2026-11-28T10:00:00Z' },
  ];

  // Ranking esperado da #2, já ordenado pela API real.
  const ranking = [
    { id: 'MAT-005', name: 'Prensa hidráulica', urgency: 'alta', waitingDays: 14, urgencyPoints: 30, score: 72 },
    { id: 'MAT-001', name: 'Rolamento', urgency: 'media', waitingDays: 12, urgencyPoints: 20, score: 56 },
    { id: 'MAT-002', name: 'Componente mecânico', urgency: 'urgente', waitingDays: 2, urgencyPoints: 40, score: 46 },
    { id: 'MAT-003', name: 'Peça de reposição', urgency: 'alta', waitingDays: 5, urgencyPoints: 30, score: 45 },
    { id: 'MAT-004', name: 'Equipamento', urgency: 'baixa', waitingDays: 8, urgencyPoints: 10, score: 34 },
  ];

  // Sequência esperada de expedições da #2.
  const skippedPress = { id: 'MAT-005', reason: 'NO_COMPATIBLE_VEHICLE' };
  const script = [
    { materialId: 'MAT-001', vehicleId: 'VEI-001', skipped: [skippedPress] },
    { materialId: 'MAT-002', vehicleId: 'VEI-002', skipped: [skippedPress] },
    { materialId: 'MAT-003', vehicleId: 'VEI-005', skipped: [skippedPress] },
  ];
  let step = 0;

  const params = new URLSearchParams(window.location.search);
  const offline = params.get('mock') === 'offline';

  function copy(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function notFound(code, message) {
    return { status: 404, body: { error: { code, message } } };
  }

  function getPriority() {
    const pendingIds = materials.filter((m) => m.status === 'pending').map((m) => m.id);
    const items = ranking
      .filter((item) => pendingIds.includes(item.id))
      .map((item, index) => ({ position: index + 1, ...item }));
    return { referenceDate: REFERENCE_DATE, items };
  }

  function getSummary() {
    const pending = materials.filter((m) => m.status === 'pending');
    let pendingTotalWeight = 0;
    for (const material of pending) pendingTotalWeight += material.weight;

    return {
      pendingCount: pending.length,
      dispatchedCount: materials.length - pending.length,
      availableVehicles: vehicles.filter((v) => v.status === 'available').length,
      pendingTotalWeight,
    };
  }

  function dispatchNext() {
    if (step >= script.length) {
      return {
        status: 200,
        body: {
          dispatched: false,
          reason: 'NO_VIABLE_MATERIAL',
          message: 'Nenhum material pendente tem veículo compatível disponível',
          skipped: [skippedPress, { id: 'MAT-004', reason: 'NO_COMPATIBLE_VEHICLE' }],
        },
      };
    }

    const next = script[step];
    step += 1;

    const material = materials.find((m) => m.id === next.materialId);
    const vehicle = vehicles.find((v) => v.id === next.vehicleId);
    material.status = 'dispatched';
    vehicle.status = 'busy';

    const dispatch = {
      id: dispatches.length + 1,
      materialId: material.id,
      vehicleId: vehicle.id,
      dispatchedAt: new Date().toISOString(),
    };
    dispatches.push({ ...dispatch, materialName: material.name });

    return {
      status: 201,
      body: { dispatched: true, material: copy(material), vehicle: copy(vehicle), dispatch, skipped: next.skipped },
    };
  }

  // Usuários de teste do seed.sql (no banco a senha fica com hash)
  const users = [
    { id: 1, name: 'Administrador', email: 'admin@flowstock.com.br', password: 'admin', role: 'admin' },
    { id: 2, name: 'Carla Lima', email: 'carla.lima@flowstock.com.br', password: '123456', role: 'operadora' },
  ];

  function login(body) {
    const { email, password } = body;
    if (!email || !password) {
      return { status: 400, body: { error: { code: 'INVALID_LOGIN_DATA', message: 'Informe o email e a senha' } } };
    }
    const user = users.find((u) => u.email === email.trim().toLowerCase() && u.password === password);
    if (!user) {
      return { status: 401, body: { error: { code: 'INVALID_CREDENTIALS', message: 'Email ou senha incorretos' } } };
    }
    return { status: 200, body: { id: user.id, name: user.name, email: user.email, role: user.role } };
  }

  function route(method, path, body) {
    const url = new URL(path, 'http://mock.local');

    if (method === 'GET' && url.pathname === '/api/materials') {
      const id = url.searchParams.get('id');
      if (id === null) return { status: 200, body: copy(materials) };

      const found = materials.find((m) => m.id === id);
      return found
        ? { status: 200, body: copy(found) }
        : notFound('MATERIAL_NOT_FOUND', `Material ${id} não encontrado`);
    }
    if (method === 'GET' && url.pathname === '/api/vehicles') return { status: 200, body: copy(vehicles) };
    if (method === 'GET' && url.pathname === '/api/priority') return { status: 200, body: getPriority() };
    if (method === 'GET' && url.pathname === '/api/dispatches') return { status: 200, body: copy(dispatches) };
    if (method === 'GET' && url.pathname === '/api/summary') return { status: 200, body: getSummary() };
    if (method === 'POST' && url.pathname === '/api/dispatch') return dispatchNext();
    if (method === 'POST' && url.pathname === '/api/login') return login(body);

    const release = url.pathname.match(/^\/api\/vehicles\/([^/]+)\/release$/);
    if (method === 'POST' && release) {
      const vehicle = vehicles.find((v) => v.id === decodeURIComponent(release[1]));
      if (!vehicle) return notFound('VEHICLE_NOT_FOUND', 'Veículo não encontrado');
      if (vehicle.status !== 'busy') {
        return { status: 409, body: { error: { code: 'VEHICLE_NOT_BUSY', message: 'O veículo não está ocupado' } } };
      }
      vehicle.status = 'available';
      return { status: 200, body: copy(vehicle) };
    }

    return notFound('ROUTE_NOT_FOUND', 'Rota não encontrada');
  }

  // Mesma assinatura usada pelo app.js: devolve { status, body } depois de um pequeno atraso,
  // para o carregamento aparecer na tela como aconteceria com a API real.
  function request(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();

    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (offline) {
          reject(new TypeError('Failed to fetch'));
          return;
        }
        resolve(route(method, path, options.body ? JSON.parse(options.body) : {}));
      }, 350);
    });
  }

  window.FlowStockMock = { request };
})();
