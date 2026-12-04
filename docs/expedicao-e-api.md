# Expedição e API · FlowStock

**Integrante 3:** Ana Maciel ([@Ana-Maciel-Say](https://github.com/Ana-Maciel-Say)) · Expedição e API

Esta é a camada que orquestra os serviços do sistema e expõe a API HTTP em Node.js + Express para o frontend e os testes.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `src/app.js` | Sobe o Express, serve o frontend (`public/`), escolhe PostgreSQL (`.env`) ou mocks e monta as rotas `/api` e os middlewares de 404 e erro |
| `src/shared/constants.js` | Centraliza `URGENCY_POINTS`, `MATERIAL_STATUS` e `VEHICLE_STATUS` em uma única constante congelada (`Object.freeze`) |
| `src/dispatch/dispatchService.js` | Implementa `dispatchNext()`, que escolhe o próximo material viável e aciona a gravação da expedição |
| `src/reports/reportService.js` | Gera o ranking (`getRanking`), o resumo com peso recursivo (`getSummary`) e o histórico (`listDispatches`) |
| `src/routes/dispatchRoutes.js` | Define as rotas `GET /api/priority`, `POST /api/dispatch`, `GET /api/dispatches` e `GET /api/summary` |
| `docs/api.md` | Contrato oficial das rotas, status HTTP, formatos de JSON e erros |
| `tests/run-all.js` | Executa em sequência todos os arquivos `*.test.js` em `tests/` |
| `tests/dispatchService.test.js` | Testes unitários do fluxo de expedição com repositórios falsos em memória |
| `tests/reportService.test.js` | Testes unitários do resumo, ranking e histórico com os dados da `#2` |

## Fluxo da expedição (`dispatchNext`, RN11–12)

A função `dispatchNext(referenceDate)` em `src/dispatch/dispatchService.js` decide quem sai sem duplicar regras dos colegas:

1. Chama `await materialService.load()` para sincronizar o índice em memória (`Map`) com o repositório.
2. Monta a fila de prioridade com `priorityService.buildQueue(materialService.listMaterials(), referenceDate)`.
3. Busca o estado atual dos veículos com `await transportService.listVehicles()`.
4. Enquanto a fila não estiver vazia, remove o próximo item com `queue.dequeue()`:
   - Garante com um `Set` (`evaluatedIds`) que cada material é avaliado **no máximo uma vez** por chamada e ignora materiais que não estão `pending`.
   - Busca um veículo com `findCompatibleVehicle(material, vehicles)`:
     - **Achou veículo:** grava a expedição com `await dispatchRepository.saveDispatch(material.id, vehicle.id)`, chama `await materialService.load()` novamente para atualizar o índice e retorna `{ dispatched: true, material, vehicle, dispatch, skipped }` com o veículo marcado como `busy`.
     - **Não achou veículo (RN11):** adiciona `{ id: material.id, reason: 'NO_COMPATIBLE_VEHICLE' }` em `skipped` e segue para o próximo material da fila, mantendo o material como `pending`.
5. **Nenhum material viável (RN12):** se a fila esvaziar sem expedir ninguém, retorna `{ dispatched: false, reason: 'NO_VIABLE_MATERIAL', message, skipped }` **sem chamar `saveDispatch`** (não toca no banco).
6. **Falha na gravação:** se `saveDispatch` lançar erro (como `NOT_ELIGIBLE`), o erro é repassado para a rota sem chamar o segundo `load()` — o rollback transacional fica no repositório do banco e não sobra estado parcial no serviço.

## Contratos da API

Todos os exemplos completos de requisição e resposta estão em [docs/api.md](api.md). Regras principais do contrato:

- **Respostas e erros:** sempre em JSON; erros seguem o formato `{ error: { code, message } }`.
- **Códigos HTTP usados:** `200` (sucesso ou `NO_VIABLE_MATERIAL`), `201` (expedição criada), `400` / `401` / `404` / `409` (erros de entrada, autenticação, não encontrado ou conflito de estado) e `500` (erro interno).
- **Rotas de expedição e relatórios (`src/routes/dispatchRoutes.js`):**
  - `GET /api/priority` → `200` com `{ referenceDate, items }`
  - `POST /api/dispatch` → `201` quando `dispatched: true`; `200` com `dispatched: false` e `reason: 'NO_VIABLE_MATERIAL'` quando nenhum material pendente tem veículo compatível
  - `GET /api/dispatches` → `200` com a lista do histórico (mais recente primeiro)
  - `GET /api/summary` → `200` com `{ pendingCount, dispatchedCount, availableVehicles, pendingTotalWeight }` (calculado recursivamente via `calculateTotalWeight`)

## Testes

- `tests/dispatchService.test.js`: valida expedição do material de maior prioridade, salto de `MAT-005` (`NO_COMPATIBLE_VEHICLE`) na sequência das 4 chamadas da `#2`, retorno `dispatched: false` sem chamar `saveDispatch`, bloqueio de reexpedição de material já expedido, avaliação única por chamada e propagação do erro `NOT_ELIGIBLE` sem estado parcial.
- `tests/reportService.test.js`: valida com os dados da `#2` o resumo (`5` pendentes, `1` expedido, `3` veículos disponíveis e `18480` kg via `calculateTotalWeight`), o ranking na data de referência e o histórico.
- Os testes rodam em silêncio com `console.assert` pelo executor `tests/run-all.js` (`npm test`), além da verificação manual das rotas HTTP com `npm start` e `curl.exe`.

## Alternativas consideradas

| Alternativa | Por que não foi usada |
|---|---|
| Buscar no array `skipped` para não repetir ID na rodada | Percorrer `skipped` custa O(n) a cada item; o `Set` local (`evaluatedIds`) verifica em O(1) sem manter estado entre chamadas |
| Exigir PostgreSQL sempre configurado no `src/app.js` | Sem os repositórios simulados em memória (`createMockRepositories`), quem ainda não configurou o `.env` não consegue subir a API nem testar as rotas |
| Retornar erro HTTP `400` ou `404` quando não há material viável | Não é falha nem requisição inválida (RN12); retornar `200` com `dispatched: false` e `skipped` permite ao frontend mostrar o motivo sem tratar como erro |
| Usar classes (`class`) ou framework de testes (Jest) | Os padrões do grupo definem funções fábrica em CommonJS sem classes e testes nativos com `console.assert` |

## Uso de IA

Usei o Antigravity (assistente de código) nas entregas das issues `#3`, `#11`, `#12` e na organização desta documentação:

- **Aceitei:** a estrutura inicial do Express e do `tests/run-all.js` (`#3`), a consolidação dos contratos em `docs/api.md`, a orquestração de `dispatchService.js` com `Set` para avaliação única (`#11`), `reportService.js`, `dispatchRoutes.js` (`#12`) e os testes unitários em memória com `console.assert`.
- **Conferi:** executei `node tests/dispatchService.test.js`, `node tests/reportService.test.js`, `npm test` e testei as 4 rotas HTTP (`GET /api/priority`, `GET /api/summary`, `GET /api/dispatches` e `POST /api/dispatch`) com `curl.exe` conferindo códigos HTTP (`200`/`201`) e JSON contra `docs/api.md`.
- **Rejeitei:** criar ou alterar arquivos de outros integrantes (`catalogRoutes.js` da `#7` e `transportService.js` da `#6`) antes do merge deles na `main`, deixando apenas um fallback temporário no `src/app.js`; também rejeitei usar classes ou frameworks externos de teste (como Jest) para respeitar os padrões do projeto.

## Perguntas da defesa

**Por que chamar `materialService.load()` antes e depois de `saveDispatch`?**
Antes, para montar a fila com o estado mais recente do banco; depois, porque quem muda o status do material é a transação SQL em `saveDispatch`, e o índice em memória (`Map`) precisa ser reconstruído para refletir o novo estado.

**Por que `POST /api/dispatch` retorna HTTP `200` (e não erro) quando nenhum material é viável?**
Porque não é uma falha do servidor nem uma requisição inválida (RN12): o sistema avaliou a fila normalmente e informou `dispatched: false` com `reason: "NO_VIABLE_MATERIAL"` e a lista `skipped` explicando o motivo de cada material pulado.

**Como o `dispatchService` evita estado parcial se a gravação no banco falhar?**
Ele não altera o repositório por conta própria nem mantém estado mutável entre chamadas: se `saveDispatch` lançar erro (ex.: `NOT_ELIGIBLE`), o erro sobe direto para a rota sem chamar o segundo `load()`, e o `ROLLBACK` do banco garante que nada mudou.
