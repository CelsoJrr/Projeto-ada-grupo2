# Documentação de alterações · FlowStock

Registro de tudo que muda no projeto. As regras e o modelo de registro estão na seção 5 do [AGENTS.md](AGENTS.md).

## Coletivo

### 2026-12-02 · regras para assistentes de IA
- **O que mudou:** criação das regras comuns para as IAs e deste registro.
- **Arquivos:** `AGENTS.md`, `CLAUDE.md`, `documentacao.md`
- **Por quê:** manter o trabalho dos cinco integrantes compatível e documentado.
- **Contratos:** nenhum
- **Como testar:** abrir o projeto com a IA e perguntar quais regras ela deve seguir.
- **Uso de IA:** Claude Code escreveu a primeira versão; o grupo ainda precisa revisar.
- **Pendências:** revisão do grupo.

## Integrante 1 · Materiais e transporte

### 2026-12-03 · #4 · dados simulados e validação
- **O que mudou:** mocks com os 6 materiais e 5 veículos da #2, devolvendo cópias, e as funções `isValidMaterial` e `isValidVehicle`.
- **Arquivos:** `src/materials/mockMaterials.js`, `src/materials/materialService.js`, `src/transport/mockVehicles.js`, `src/transport/transportService.js`, `tests/materialService.test.js`, `tests/transportService.test.js`, `tests/fixtures/catalogConstants.js`.
- **Por quê:** desenvolver o catálogo antes do banco e impedir que registros inválidos entrem no índice.
- **Contratos:** mocks seguem a interface do repositório da #2. A validação espera `URGENCY_POINTS` (objeto), `MATERIAL_STATUS` e `VEHICLE_STATUS` (lista ou objeto) em `src/shared/constants.js`, da #3.
- **Como testar:** `node tests/materialService.test.js` e `node tests/transportService.test.js`.
- **Uso de IA:** Claude Code escreveu o código e os testes e os executou. Foi descartado criar `src/shared/constants.js` nesta tarefa, por ser da área do Integrante 3.
- **Pendências:** a #3 precisa entregar `src/shared/constants.js` antes do merge; depois, apagar `tests/fixtures/catalogConstants.js` e a linha que o carrega nos dois testes.

### 2026-12-03 · #5 · índice de materiais com Map
- **O que mudou:** `createMaterialService(repository)`, que devolve `{ load, listMaterials, getMaterial }`. O `load()` busca os materiais no repositório, valida cada um e reconstrói o `Map` (chave = `id`). Ele devolve `{ total, rejected: [{ id, reason }] }`, com `reason` igual a `INVALID_MATERIAL` ou `DUPLICATE_ID`. Com ID repetido, o primeiro fica no índice. O índice só é trocado no fim, então uma falha do repositório mantém o anterior. `listMaterials` e `getMaterial` são síncronas e devolvem cópias. Também foi apagado o `tests/fixtures/catalogConstants.js`, que não é mais necessário desde a #3.
- **Arquivos:** `src/materials/materialService.js`, `tests/materialService.test.js`, `tests/transportService.test.js` (só a linha do fixture), `tests/fixtures/catalogConstants.js` (apagado).
- **Por quê:** buscar material por código em O(1) com `Map.get`, em vez de percorrer um array com `find`. O banco continua sendo a fonte da verdade, por isso o `load()` pode ser chamado de novo depois de cada expedição.
- **Contratos:** segue a #2 e a #5 (`getMaterial` e `listMaterials` síncronas depois de `await load()`). O formato dos rejeitados não estava fechado na #2 e foi definido aqui.
- **Como testar:** `npm test` ou `node tests/materialService.test.js`.
- **Uso de IA:** Claude Code escreveu o serviço e os testes e os executou (Node 24; não testado no Node 18). Foi rejeitado ler o `Map` direto nas rotas: as funções devolvem cópias para ninguém alterar o índice sem querer.
- **Pendências:** nenhuma

### 2026-12-03 · #6 · serviço de transporte e veículo compatível
- **O que mudou:** `createTransportService(repository)`, que devolve `{ listVehicles }` só com veículos válidos, e a função pura `findCompatibleVehicle(material, vehicles)`: entre os disponíveis com peso e volume suficientes, devolve o de menor ID, ou `null`.
- **Arquivos:** `src/transport/transportService.js`, `tests/transportService.test.js`.
- **Por quê:** a expedição precisa escolher um veículo de forma previsível. A função percorre o array uma vez (O(v)), sem ordenar nem alterar o que recebe.
- **Contratos:** segue a #6. `findCompatibleVehicle` é exportada pelo módulo, não pelo objeto do serviço.
- **Como testar:** `node tests/transportService.test.js`.
- **Uso de IA:** Claude Code escreveu o serviço e os testes e os executou (Node 24; não testado no Node 18). Foi rejeitado ordenar o array para pegar o menor ID, porque um percurso basta e não mexe nos dados recebidos.
- **Pendências:** nenhuma

### 2026-12-03 · #7 · rotas do catálogo
- **O que mudou:** `createCatalogRoutes({ materialService, transportService })` com `GET /api/materials` (lista, ou um material com `?id=`; 404 `MATERIAL_NOT_FOUND`) e `GET /api/vehicles`.
- **Arquivos:** `src/routes/catalogRoutes.js`, `tests/catalogRoutes.test.js`.
- **Por quê:** o frontend precisa listar e buscar materiais e veículos. As rotas só chamam os serviços.
- **Contratos:** segue o `docs/api.md`. O módulo exporta a própria função (`module.exports = createCatalogRoutes`). A rota de materiais chama `load()` a cada pedido, para refletir o estado atual do repositório.
- **Como testar:** `npm test` ou `node tests/catalogRoutes.test.js`.
- **Uso de IA:** Claude Code escreveu as rotas e os testes e os executou (Node 24; não testado no Node 18 nem com o PostgreSQL). Foi rejeitado alterar o `src/app.js` nesta tarefa, por ser da área do Integrante 3.
- **Pendências:** o Integrante 3 precisa registrar o router no `app.js`; depende do merge da #6.

### 2026-12-04 · #20 · minha parte no README
- **O que mudou:** no README, alternativas do catálogo (Map para veículos, Set para IDs e `sort` para escolher o veículo) na seção 5, custo de construir o índice de materiais na seção 6, testes do catálogo na seção 8 e a minha linha no registro de uso de IA na seção 13.
- **Arquivos:** `README.md`, `documentacao.md`.
- **Por quê:** a #20 pede que cada integrante complete a própria parte do README com estruturas, alternativas, Big O, testes e uso de IA.
- **Contratos:** nenhum
- **Como testar:** ler as seções 5, 6, 8 e 13 do README. Os testes citados foram conferidos com os arquivos em `tests/`.
- **Uso de IA:** Claude Code escreveu os textos a partir do código e dos registros anteriores. Foi rejeitado mexer nos `TODO` das seções 4 e 7, que são da área do Integrante 2.
- **Pendências:** nenhuma da minha parte. Continuam no README os `TODO` das seções 4 e 7 e as linhas de IA dos outros integrantes.

## Integrante 2 · Priorização e fila

### 2026-12-03 · #8 · cálculo de prioridade
- **O que mudou:** cálculo dos dias de espera e da pontuação, com desempate por data de chegada e ID.
- **Arquivos:** `src/priority/priorityCalculator.js`, `tests/priorityCalculator.test.js`, `tests/fixtures/priorityCalculator.js`.
- **Por quê:** calcular a pontuação dos materiais e fornecer a ordem usada pela fila.
- **Contratos:** proposta da #2, com o comparador retornando valor negativo quando o primeiro item deve sair antes.
- **Como testar:** `node tests/priorityCalculator.test.js`.
- **Uso de IA:** Codex implementou e verificou o cálculo e os testes. A constante compartilhada em produção segue a localização prevista na #3.
- **Pendências:** revisar a decisão da #2 e retirar a simulação dos testes quando o módulo compartilhado da #3 entrar na `main`.

### 2026-12-03 · #9 · fila de prioridade
- **O que mudou:** fila implementada com um array privado, mantido da menor para a maior prioridade.
- **Arquivos:** `src/priority/priorityQueue.js`, `tests/priorityQueue.test.js`.
- **Por quê:** consultar e remover o item mais prioritário pelo fim do array. `enqueue` e `toArray` custam O(n), enquanto `dequeue`, `peek`, `size` e `isEmpty` custam O(1).
- **Contratos:** nenhum contrato compartilhado mudou. `toArray` devolve uma cópia em ordem de expedição.
- **Como testar:** `node tests/priorityQueue.test.js`.
- **Uso de IA:** Codex implementou a fila e verificou a ordem de remoção, os empates e a cópia do array.
- **Pendências:** confirmação do professor sobre a estrutura prevista na #2.

### 2026-12-03 · #10 · montagem da fila e soma recursiva
- **O que mudou:** `buildQueue` enfileira materiais pendentes com o detalhamento da pontuação. `calculateTotalWeight` soma recursivamente o peso dos pendentes.
- **Arquivos:** `src/priority/priorityService.js`, `src/priority/totalWeight.js`, `tests/priorityService.test.js`, `tests/totalWeight.test.js`, `tests/fixtures/priorityMaterials.js`.
- **Por quê:** fornecer à expedição a fila pronta e ao resumo o peso total dos materiais pendentes.
- **Contratos:** itens da fila usam `{ material, urgencyPoints, waitingDays, score }`, conforme a #10.
- **Como testar:** `node tests/priorityService.test.js` e `node tests/totalWeight.test.js`. Os dados da #2 geram o ranking previsto e a soma de 18.480 kg.
- **Uso de IA:** Codex implementou o serviço e a recursão e verificou os resultados com os dados simulados da #2.
- **Pendências:** integração com a API após a #3.

### 2026-12-04 · #20 · identificação do Integrante 2 no README
- **O que mudou:** inclusão do nome Eduardo Padilha com link para o perfil GitHub Jet-black999.
- **Arquivos:** `README.md`.
- **Por quê:** identificar o responsável pelo módulo de priorização e fila na seção da equipe.
- **Contratos:** nenhum.
- **Como testar:** conferir o nome e o destino do link na linha do Integrante 2.
- **Uso de IA:** Codex atualizou a linha da equipe e conferiu o texto e o link.
- **Pendências:** validação local pelo integrante.

### 2026-12-04 · #20 · lista completa de integrantes no README
- **O que mudou:** preenchimento dos nomes da equipe e inclusão dos links para os perfis do GitHub na tabela de integrantes.
- **Arquivos:** `README.md`.
- **Por quê:** identificar as cinco pessoas e facilitar o acesso aos seus perfis.
- **Contratos:** nenhum.
- **Como testar:** conferir a ordem dos integrantes, a capitalização dos nomes e os destinos dos links na seção da equipe.
- **Uso de IA:** Codex atualizou a tabela e conferiu os nomes e links.
- **Pendências:** validação local pelo integrante.

## Integrante 3 · Expedição e API

### 2026-12-03 · #3 · esqueleto do projeto e servidor Express
- **O que mudou:** inicialização do `package.json` (`flowstock`), instalação do `express`, criação das pastas base com `.gitkeep`, criação de `src/shared/constants.js` (`URGENCY_POINTS`, `MATERIAL_STATUS`, `VEHICLE_STATUS`), servidor base em `src/app.js` (com `express.json()`, `express.static`, `GET /api/health`, 404 para `/api` e middleware de erro `{ error: { code, message } }`), executor sequencial `tests/run-all.js` e documentação de contratos em `docs/api.md`. Conferido que `.gitignore` já ignora `node_modules/` e `.env`.
- **Arquivos:** `package.json`, `package-lock.json`, `src/shared/constants.js`, `src/app.js`, `tests/run-all.js`, `docs/api.md`, `documentacao.md` e `.gitkeep` em `public/`, `src/materials/`, `src/transport/`, `src/priority/`, `src/dispatch/`, `src/reports/`, `src/database/`, `src/routes/`, `src/shared/`, `database/`, `tests/`, `docs/`.
- **Por quê:** fornecer a base mínima na `main` para todos os integrantes trabalharem em paralelo e disponibilizar os exemplos de resposta da API para o frontend.
- **Contratos:** consolidados os contratos da issue `#2` em `src/shared/constants.js` e `docs/api.md` (sem alterar contratos combinados).
- **Como testar:** `npm test` e `npm start` (verificando `GET http://localhost:3000/api/health`).
- **Uso de IA:** Antigravity gerou os arquivos do esqueleto, o executor de testes e `docs/api.md` a partir das issues `#2` e `#3`, e executou a verificação local. Nada foi rejeitado nesta etapa.
- **Pendências:** nenhuma

### 2026-12-03 · #11 · serviço de expedição (dispatchService)
- **O que mudou:** implementação de `createDispatchService({ materialService, transportService, priorityService, dispatchRepository })` com `dispatchNext(referenceDate)` seguindo o fluxo da #11: recarrega materiais, monta a fila com `buildQueue`, busca veículos, percorre a fila avaliando cada material no máximo uma vez, registra em `skipped` com `NO_COMPATIBLE_VEHICLE` quando não há veículo compatível (RN11), grava com `saveDispatch` e recarrega o índice quando encontra veículo, retorna `{ dispatched: false, reason: 'NO_VIABLE_MATERIAL', message, skipped }` sem tocar no banco quando nenhum é viável (RN12) e propaga erros do `saveDispatch` (ex.: `NOT_ELIGIBLE`) sem estado parcial. Adicionados testes com repositórios falsos em memória em `tests/dispatchService.test.js`.
- **Arquivos:** `src/dispatch/dispatchService.js`, `tests/dispatchService.test.js`, `documentacao.md`
- **Por quê:** implementar a regra de negócio da expedição automática do primeiro material viável na fila de prioridade (RF08, RN08–12).
- **Contratos:** nenhum contrato compartilhado alterado; segue as assinaturas e formatos de resposta definidos na `#2`, `#11` e `docs/api.md`. Aceita `findCompatibleVehicle` injetado em `transportService` ou exportado por `src/transport/transportService.js`.
- **Como testar:** `node tests/dispatchService.test.js` e `npm test` (devem executar em silêncio e sair com código 0).
- **Uso de IA:** Antigravity implementou `src/dispatch/dispatchService.js`, os testes em `tests/dispatchService.test.js` e o registro em `documentacao.md`, e executou a suíte local. Nos testes foi usado um dublê local de `findCompatibleVehicle` porque a `#6` ainda não estava na `main`.
- **Pendências:** na integração da `#12`, conectar `dispatchService` às rotas de expedição e ao `transportService` definitivo da `#6`.

### 2026-12-03 · #12 · serviço de relatórios e rotas da API (reportService e dispatchRoutes)
- **O que mudou:** criação de `src/reports/reportService.js` (`getRanking`, `getSummary` usando `calculateTotalWeight` e `listDispatches`), `src/routes/dispatchRoutes.js` (`GET /api/priority`, `POST /api/dispatch`, `GET /api/dispatches`, `GET /api/summary`), ligação dos serviços e rotas com repositórios simulados em `src/app.js` (com fallback temporário para `transportService` e registro automático de `catalogRoutes` quando a `#7` existir) e testes em `tests/reportService.test.js`.
- **Arquivos:** `src/reports/reportService.js`, `src/routes/dispatchRoutes.js`, `src/app.js`, `tests/reportService.test.js`, `documentacao.md`
- **Por quê:** expor os endpoints de ranking, expedição, histórico e resumo conforme o contrato em `docs/api.md` e validar o cálculo de resumo com os dados da `#2`.
- **Contratos:** nenhum contrato alterado em `docs/api.md`; `POST /api/dispatch` responde `201` quando expede e `200` com `dispatched: false` quando não há material viável.
- **Como testar:** `node tests/reportService.test.js`, `npm test` e `npm start` (chamando `GET /api/priority`, `POST /api/dispatch`, `GET /api/dispatches` e `GET /api/summary`).
- **Uso de IA:** Antigravity implementou `reportService`, `dispatchRoutes`, a montagem inicial com mocks em `src/app.js`, os testes e o registro em `documentacao.md`, e verificou a suíte e as 4 rotas HTTP localmente.
- **Pendências:** na `main`, mesclar antes a `#11` (PR `#38`), a `#6` (`createTransportService`/`findCompatibleVehicle`) e a `#7` (`src/routes/catalogRoutes.js`); depois, na tarefa de integração com o banco, trocar os repositórios simulados de `src/app.js` pelos repositórios PostgreSQL do Integrante 4.

### 2026-12-04 · #20 · seção de Expedição e API e uso de IA no README
- **O que mudou:** criação de `docs/expedicao-e-api.md` com fluxo da expedição (RN11–12), contratos da API, testes, uso de IA detalhado e perguntas de defesa; atualização da seção 11 (nome Ana Maciel e link para `docs/expedicao-e-api.md`) e da seção 13 (linha de uso de IA da Integrante 3) no `README.md`.
- **Arquivos:** `docs/expedicao-e-api.md`, `README.md`, `documentacao.md`
- **Por quê:** atender aos requisitos da issue `#20` para o módulo do Integrante 3 sem sobrescrever as seções dos demais integrantes.
- **Contratos:** nenhum contrato alterado.
- **Como testar:** abrir `README.md`, conferir a linha da Integrante 3 nas seções 11 e 13 e verificar os links para `docs/expedicao-e-api.md` e `docs/api.md`; rodar `npm test`.
- **Uso de IA:** Antigravity redigiu `docs/expedicao-e-api.md` e atualizou `README.md` e `documentacao.md` com base no código e nos registros reais das entregas `#3`, `#11` e `#12`.
- **Pendências:** os demais integrantes preencherem suas próprias linhas e removerem os `TODO` restantes na `#20`.

### 2026-12-04 · #20 · detalhamento dos resumos e citação explícita do Antigravity no README
- **O que mudou:** ampliação dos resumos da Integrante 3 no `README.md` seguindo o padrão dos demais integrantes: uso efetivo do `Set` (`evaluatedIds`) na seção 4, alternativas consideradas do módulo na seção 5, custos de `dispatchNext` e `GET /api/summary` na seção 6, cobertura de `dispatchService.test.js`, `reportService.test.js` e `dispatchRoutes.js` na seção 8, resumo de entregas na seção 11 e citação explícita ao **Antigravity** na seção 13 (mantendo o link para `docs/expedicao-e-api.md#uso-de-ia`); adicionada também a tabela de alternativas consideradas em `docs/expedicao-e-api.md`.
- **Arquivos:** `README.md`, `docs/expedicao-e-api.md`, `documentacao.md`
- **Por quê:** alinhar o nível de detalhe da documentação da Integrante 3 aos exemplos de Celso (Integrante 1) e Isadora (Integrante 4) e deixar a ferramenta de IA explicitada diretamente no `README.md`.
- **Contratos:** nenhum contrato alterado.
- **Como testar:** conferir no `README.md` as seções 4, 5, 6, 8, 11 e 13 e em `docs/expedicao-e-api.md` a seção `Alternativas consideradas`.
- **Uso de IA:** Antigravity redigiu os ajustes de documentação com base no código e nos registros reais já existentes em `src/app.js`, `src/dispatch/dispatchService.js`, `src/reports/reportService.js`, `src/routes/dispatchRoutes.js` e `tests/`.
- **Pendências:** os demais integrantes preencherem suas próprias linhas e removerem os `TODO` restantes na `#20`.

## Integrante 4 · PostgreSQL e SQL

### 2026-12-03 · #13 · schema e dados fictícios
- **O que mudou:** criação das tabelas materials, vehicles e dispatches, do DER e dos dados fictícios. O seed.sql carrega os dados compartilhados da #2; o seed-demo.sql, opcional, acrescenta dados para a apresentação.
- **Arquivos:** `database/schema.sql`, `database/seed.sql`, `database/seed-demo.sql`, `docs/der.md`
- **Por quê:** o banco precisa ser reproduzível e ter os mesmos registros dos mocks e do JSON simulado.
- **Contratos:** seed.sql igual à #2 (6 materiais, 5 veículos, MAT-006 expedido no VEI-004 em 2026-11-28T10:00:00Z). Urgência baixa/media/alta/urgente e estados pending/dispatched e available/busy/maintenance garantidos por CHECK.
- **Como testar:** no pgAdmin, criar o banco flowstock e rodar schema.sql e seed.sql. `SELECT count(*) FROM materials;` retorna 6. Com o seed-demo.sql, retorna 50.
- **Uso de IA:** Claude ajudou a modelar as tabelas, fez o DER e gerou os dados extras com valores realistas de peso e volume. Conferi os dados da #2 e rodei os scripts no meu PostgreSQL.
- **Pendências:** nenhuma.

### 2026-12-03 · #14 · conexão com o banco e catalogRepository
- **O que mudou:** conexão com o PostgreSQL (`pool.js`) configurada pelo `.env`, e o `catalogRepository` com `listMaterials()`, `getMaterial(id)` e `listVehicles()`. Também o `setup.js`, que cria as tabelas e carrega o seed sem precisar do pgAdmin, e a seção "Como executar" do README.
- **Arquivos:** `package.json`, `package-lock.json`, `.env.example`, `src/database/pool.js`, `src/database/catalogRepository.js`, `src/database/setup.js`, `tests/catalogRepository.test.js`, `README.md`
- **Por quê:** os serviços precisam ler materiais e veículos do banco no mesmo formato dos mocks, para trocar o mock pelo banco sem mudar mais nada.
- **Contratos:** devolve Material e Veículo da #2 em camelCase. NUMERIC vira Number (o pg devolve texto) e a data vem como 'YYYY-MM-DD' com `to_char`, sem problema de fuso horário. `getMaterial` de ID inexistente devolve `null`. Consultas parametrizadas ($1) e `ORDER BY id`.
- **Como testar:** configurar o `.env`, rodar `node src/database/setup.js` e depois `npm test`. Sem `.env`, o teste do banco é pulado e os outros rodam normalmente.
- **Uso de IA:** Claude escreveu a conexão, o repositório, o setup e os testes, e rodou tudo num PostgreSQL de teste. O teste do banco é pulado sem `.env`, para o `npm test` de quem não tem o PostgreSQL não quebrar.
- **Pendências:** nenhuma. Novas dependências: `pg` e `dotenv` (avisado no grupo).

### 2026-12-03 · #30 · tabela users e usuários de teste do login
- **O que mudou:** criação da tabela users para a tela de login do mockup, com dois usuários de teste fictícios. A senha é guardada só como hash, com a extensão pgcrypto do próprio PostgreSQL.
- **Arquivos:** `database/schema.sql`, `database/seed.sql`, `docs/der.md`
- **Por quê:** o mockup tem tela de login com email e senha, mas o banco ainda não tinha usuários.
- **Contratos:** perfis `operadora` e `admin` garantidos por CHECK; email único. Usuários de teste: admin@flowstock.com.br (senha admin) e carla.lima@flowstock.com.br (senha 123456). Para conferir a senha: `WHERE email = $1 AND password_hash = crypt($2, password_hash)`.
- **Como testar:** no pgAdmin, rodar schema.sql e seed.sql. `SELECT name, role FROM users WHERE email = 'admin@flowstock.com.br' AND password_hash = crypt('admin', password_hash);` retorna o Administrador; com senha errada, não retorna nada.
- **Uso de IA:** Claude sugeriu guardar a senha com hash usando pgcrypto (sem dependência nova), escreveu a tabela e os usuários de teste e atualizou o DER. Testei o login dos dois usuários no PostgreSQL.
- **Pendências:** função no repositório para conferir email e senha (junto com a #14); rota `POST /api/login` e tela de login ficam com quem cuida da API e do front.

### 2026-12-03 · #15 · dispatchRepository: histórico e transação de expedição
- **O que mudou:** `dispatchRepository` com `listDispatches()` (histórico com o nome do material, mais recente primeiro) e `saveDispatch(materialId, vehicleId)`, que expede em uma única transação: muda o material para `dispatched`, o veículo para `busy` e grava o histórico, ou não muda nada.
- **Arquivos:** `src/database/dispatchRepository.js`, `tests/dispatchRepository.test.js`
- **Por quê:** a expedição precisa ficar salva no banco (RF09, RF10) e nunca pode ficar pela metade, por exemplo o material expedido sem veículo (RN08-10).
- **Contratos:** os da #2. `listDispatches()` devolve `[{ id, materialId, materialName, vehicleId, dispatchedAt }]` e `saveDispatch` devolve `{ id, materialId, vehicleId, dispatchedAt }`, com a data em texto ISO (`2026-11-28T10:00:00.000Z`). Se o material não estiver pendente ou o veículo não estiver disponível (ou o ID não existir), lança erro com `code: 'NOT_ELIGIBLE'` e desfaz tudo (ROLLBACK).
- **Como testar:** configurar o `.env` e rodar `npm test`. O teste recarrega o seed e confere a expedição válida, material já expedido, veículo ocupado com rollback e os dados continuando no banco num processo novo. Sem `.env`, é pulado.
- **Uso de IA:** Claude escreveu o repositório e os testes e rodou tudo num PostgreSQL de teste. Também conferiu que o teste falha quando o ROLLBACK é tirado, para ter certeza de que ele testa a transação de verdade.
- **Pendências:** nenhuma. Depende do PR da #14 (`pool.js` e `setup.js`).

### 2026-12-03 · #20 · seção do banco de dados no README
- **O que mudou:** criação do `docs/banco-de-dados.md`, que explica a parte do banco (modelo relacional, transação com rollback, como instalar e rodar, testes, alternativas, uso de IA e perguntas da defesa). No README entram só o nome na tabela da equipe, um título com o link para esse arquivo e uma linha no registro de uso de IA.
- **Arquivos:** `docs/banco-de-dados.md`, `README.md`
- **Por quê:** a #20 pede que cada integrante documente o próprio módulo. Ficou num arquivo separado para o README não crescer demais.
- **Contratos:** nenhum.
- **Como testar:** abrir o README no GitHub, clicar no link da seção "Banco de dados (Integrante 4)" e conferir que o arquivo abre.
- **Uso de IA:** Claude escreveu o texto a partir do código e das issues #13, #14, #15 e #30.
- **Pendências:** nenhuma.

### 2026-12-03 · #20 · logo no README e testes do banco em silêncio
- **O que mudou:** o logo do front (o mesmo do menu lateral), com o nome FlowStock ao lado e alinhado, virou o arquivo `docs/logo-titulo.svg` e aparece centralizado no topo do README. O nome fica azul para ser lido no tema claro e no escuro do GitHub. Os testes do banco não mostram mais a mensagem "pulado" quando não existe `.env`.
- **Arquivos:** `docs/logo-titulo.svg`, `README.md`, `tests/catalogRepository.test.js`, `tests/dispatchRepository.test.js`
- **Por quê:** o enunciado pede testes que rodam em silêncio, e o README fica com a identidade visual do sistema.
- **Contratos:** nenhum.
- **Como testar:** `npm test` sem `.env` e com `.env`: nos dois casos não aparece nenhuma mensagem. Abrir o README no GitHub e ver o logo no topo.
- **Uso de IA:** Claude copiou o desenho do logo do `public/index.html` e das cores do `public/styles.css` e ajustou os testes. Testado com e sem banco.
- **Pendências:** nenhuma.

### 2026-12-03 · #19 · app.js ligado ao PostgreSQL
- **O que mudou:** o `app.js` passa a usar o `catalogRepository` e o `dispatchRepository` quando o `.env` está preenchido. Sem `.env`, continua com os dados simulados.
- **Arquivos:** `src/app.js`
- **Por quê:** a Ana pediu ajuda com a integração; a troca dos repositórios é a tarefa da #19.
- **Contratos:** nenhum. Os repositórios já seguiam os nomes e formatos da #2. Combinado com a Ana antes de mexer no `app.js`.
- **Como testar:** com o banco criado (`schema.sql` + `seed.sql`) e o `.env`, rode `npm start`; o terminal mostra "Dados: PostgreSQL". Testado com a sequência da #19: 1º clique sai MAT-001 no VEI-001 (MAT-005 pulado), 2º MAT-002 no VEI-002, 3º MAT-003 no VEI-005, 4º nada é expedido. Depois de reiniciar o servidor, histórico e estados continuam iguais. `npm test` passa com e sem `.env`.
- **Uso de IA:** Claude escreveu a troca e rodou o teste ponta a ponta; mantive os dados simulados como alternativa para quem não tiver o banco instalado.
- **Pendências:** testar pela interface no meu PC.

### 2026-12-04 · #19 · botão "Entrega concluída" e mensagem curta
- **O que mudou:** veículo ocupado ganhou o botão "Entrega concluída", que o deixa disponível de novo. Quando não há veículo livre, a mensagem vermelha virou uma linha só, e a lista de materiais pulados mostra no máximo 3.
- **Arquivos:** `src/database/catalogRepository.js` (`releaseVehicle`), `src/transport/transportService.js`, `src/routes/catalogRoutes.js` (`POST /api/vehicles/:id/release`), `src/app.js` (dados simulados), `public/app.js`, `public/index.html`, `public/styles.css`, `public/mockApi.js`, `docs/api.md` e testes de repositório, serviço e rota.
- **Por quê:** na demonstração os veículos ficavam todos ocupados para sempre e o sistema travava com uma mensagem enorme. Agora o ciclo é completo: expedir, concluir a entrega e expedir de novo.
- **Contratos:** rota nova `POST /api/vehicles/:id/release` (erros `VEHICLE_NOT_FOUND` 404 e `VEHICLE_NOT_BUSY` 409), documentada em `docs/api.md`. Mexe nas áreas do Celso (rota e serviço), da Ana (`app.js`) e da Fran (tela); grupo avisado antes.
- **Como testar:** `node src/database/setup.js --demo`, `npm start`, clicar em "Expedir agora" até aparecer "Nenhum veículo livre", ir em Veículos, clicar em "Entrega concluída" e expedir de novo. Testado com o banco e com `?mock`. `npm test` passa com e sem `.env`.
- **Uso de IA:** Claude escreveu o código e os testes e testou pela tela; a regra de só liberar veículo ocupado (não o em manutenção) fica no banco, no `WHERE status = 'busy'`.
- **Pendências:** nenhuma.

### 2026-12-04 · #20 · ajustes no README
- **O que mudou:** tirei a linha "Status: rascunho", troquei o comando de testes por `npm test`, adicionei a rota `POST /api/vehicles/:id/release` na tabela de rotas e atualizei a regra de negócio do veículo, que agora volta a ficar disponível com o botão "Entrega concluída".
- **Arquivos:** `README.md`
- **Por quê:** deixar o README igual ao sistema entregue, como o enunciado pede.
- **Contratos:** nenhum.
- **Como testar:** ler as seções 3, 8 e 9 do README e rodar `npm test`.
- **Uso de IA:** Claude conferiu o README com o enunciado e apontou o que estava desatualizado.
- **Pendências:** nomes da equipe (seção 11), linhas de uso de IA dos outros integrantes (seção 13) e explicação da recursão (seção 7), que cada dono precisa escrever.

### 2026-12-04 · #21 · sistema publicado no Render
- **O que mudou:** publiquei o FlowStock no Render (site + banco PostgreSQL grátis) e coloquei o link "Abra aqui" no topo do README.
- **Arquivos:** `README.md`
- **Por quê:** ter um link público para o professor e o grupo abrirem o sistema sem instalar nada.
- **Contratos:** nenhum.
- **Como testar:** abrir https://flowstock-mfhp.onrender.com (o primeiro acesso pode levar uns 50 segundos).
- **Uso de IA:** Claude configurou o serviço e o banco no Render pelo navegador; a senha do banco foi colada por mim, não pela IA.
- **Pendências:** no plano grátis o site dorme depois de 15 minutos, os dados voltam ao início quando ele acorda, e o banco vence em 03/01/2027. Mudanças no código precisam de "Manual Deploy" no Render.

### 2026-12-04 · #20 · sumário no README
- **O que mudou:** adicionei um sumário no começo do README, com link para cada uma das 14 seções.
- **Arquivos:** `README.md`
- **Por quê:** facilitar a navegação do professor e do grupo no README, que ficou longo.
- **Contratos:** nenhum.
- **Como testar:** abrir o README no GitHub e clicar nos links do sumário.
- **Uso de IA:** Claude montou o sumário e conferiu se os links batem com os títulos.
- **Pendências:** nenhuma.

### 2026-12-04 · login · tela de login e rota POST /api/login
- **O que mudou:** criei a tela de login (`login.html` e `login.js`), a rota `POST /api/login` e a função `findUserByLogin`, que confere a senha com hash dentro do PostgreSQL. O painel agora volta para o login se ninguém entrou, e mostra o nome do usuário com um botão de sair. No modo sem banco e no `?mock`, os mesmos 2 usuários de teste funcionam.
- **Arquivos:** `src/database/userRepository.js`, `src/routes/authRoutes.js`, `src/app.js`, `public/login.html`, `public/login.js`, `public/index.html`, `public/app.js`, `public/styles.css`, `public/mockApi.js`, `tests/authRoutes.test.js`, `tests/userRepository.test.js`, `docs/api.md`, `docs/banco-de-dados.md`, `README.md`
- **Por quê:** o grupo decidiu fazer a tela de login do mockup e eu fiquei com ela. A tabela `users` e os usuários de teste já existiam (#30).
- **Contratos:** nova rota `POST /api/login` (documentada no `docs/api.md`). Mexi em arquivos de outras áreas (`src/app.js`, `public/`) por decisão do grupo; aviso no grupo.
- **Como testar:** `npm test`; abrir http://localhost:3000, entrar com `admin@flowstock.com.br` / `admin` ou `carla.lima@flowstock.com.br` / `123456`; senha errada mostra "Email ou senha incorretos".
- **Uso de IA:** Claude escreveu o código e os testes comigo e testou a tela no navegador. Ficou de fora token ou sessão no servidor, para manter simples de explicar.
- **Pendências:** as rotas da API não são protegidas pelo login (só a tela). No Render, precisa de "Manual Deploy" para o login aparecer.

### 2026-12-04 · login · visual novo da tela de login
- **O que mudou:** a tela de login ficou com o layout do mockup: lado escuro com a marca e a frase do sistema, e lado claro com o logo, o formulário, o erro com ícone e a lista dos usuários de teste. Tirei os números do mockup (pendentes, expedidos e veículos). Em tela pequena, aparece só o formulário.
- **Arquivos:** `public/login.html`, `public/styles.css`
- **Por quê:** deixar a tela igual ao mockup que o grupo escolheu.
- **Contratos:** nenhum. Os ids usados pelo `login.js` não mudaram.
- **Como testar:** abrir `public/login.html?mock` ou o site; senha errada mostra o erro, e `admin@flowstock.com.br` / `admin` entra no painel.
- **Uso de IA:** Claude montou o HTML e o CSS a partir da imagem do mockup e testou no navegador.
- **Pendências:** nenhuma.

### 2026-12-04 · login · senha dos usuários de teste na tela
- **O que mudou:** a lista de usuários de teste da tela de login agora mostra a senha ao lado do email.
- **Arquivos:** `public/login.html`
- **Por quê:** facilitar o login na apresentação.
- **Contratos:** nenhum.
- **Como testar:** abrir a tela de login e conferir `carla.lima@flowstock.com.br / 123456` e `admin@flowstock.com.br / admin`.
- **Uso de IA:** Claude fez a alteração.
- **Pendências:** nenhuma.

### 2026-12-04 · README · apresentação do projeto e ferramentas
- **O que mudou:** no começo do README, expliquei o que o sistema faz, o que dá para fazer em cada tela (login, painel, materiais, veículos e histórico) e coloquei ícones das ferramentas usadas. O sumário ficou com os links um ao lado do outro.
- **Arquivos:** `README.md`
- **Por quê:** dar contexto rápido de quem abre o repositório, sem deixar o começo longo.
- **Contratos:** nenhum.
- **Como testar:** abrir o README no GitHub e conferir o texto, os ícones e os links do sumário.
- **Uso de IA:** Claude escreveu o texto a partir das telas e do código.
- **Pendências:** nenhuma.

### 2026-12-04 · README · sumário em duas colunas
- **O que mudou:** o sumário voltou a ser lista, agora dividida em duas colunas de 7 itens.
- **Arquivos:** `README.md`
- **Por quê:** os links um ao lado do outro ficaram difíceis de ler; em duas colunas o sumário fica curto e organizado.
- **Contratos:** nenhum.
- **Como testar:** abrir o README no GitHub e clicar nos links do sumário.
- **Uso de IA:** Claude fez a alteração.
- **Pendências:** nenhuma.

### 2026-12-04 · README · começo mais curto e ícones novos
- **O que mudou:** tirei do começo do README as 2 linhas sobre a Ada (já estão na Referência) e juntei a explicação do sistema em um parágrafo curto. Os ícones das ferramentas passaram a ser do skillicons.dev (JavaScript, Node.js, Express, PostgreSQL, HTML, CSS, npm, Git e GitHub).
- **Arquivos:** `README.md`
- **Por quê:** deixar o começo mais curto e com ícones no estilo que o grupo prefere.
- **Contratos:** nenhum.
- **Como testar:** abrir o README no GitHub e conferir o texto e os ícones.
- **Uso de IA:** Claude fez a alteração.
- **Pendências:** nenhuma.

### 2026-12-04 · README · texto de abertura mais claro
- **O que mudou:** reescrevi o parágrafo do começo do README para explicar o que a API é e para que serve, sem detalhes técnicos.
- **Arquivos:** `README.md`
- **Por quê:** o texto anterior estava confuso para quem abre o repositório pela primeira vez.
- **Contratos:** nenhum.
- **Como testar:** abrir o README no GitHub e ler o primeiro parágrafo.
- **Uso de IA:** Claude reescreveu o texto.
- **Pendências:** nenhuma.

### 2026-12-04 · docs · minha parte atualizada (login e Render)
- **O que mudou:** no `docs/banco-de-dados.md`, acrescentei os testes do login, uma seção sobre o sistema online no Render (como atualizar e o que acontece no plano grátis), o login e o Render no uso de IA e 2 perguntas da defesa. No README, a seção 11 e a linha de uso de IA agora citam a integração com o back-end, o login e o Render.
- **Arquivos:** `docs/banco-de-dados.md`, `README.md`
- **Por quê:** a documentação da minha parte só falava do banco, e eu também fiz o login e a publicação no Render.
- **Contratos:** nenhum.
- **Como testar:** abrir os 2 arquivos no GitHub e conferir as seções novas.
- **Uso de IA:** Claude escreveu os textos a partir do que foi feito.
- **Pendências:** nenhuma.

### 2026-12-04 · front · animações no login e no painel
- **O que mudou:** no login, um caminhão atravessa o lado escuro em loop, o formulário dá uma tremidinha quando o login falha e o botão mostra uma bolinha girando com "Entrando…". No painel, os números do resumo sobem do 0 na primeira vez que a tela abre e, ao expedir, a linha do material desliza e some e aparece um aviso verde "Expedido no veículo X" no canto da tela. Quem pede menos movimento no sistema operacional não vê as animações.
- **Arquivos:** `public/login.html`, `public/login.js`, `public/app.js`, `public/styles.css`
- **Por quê:** deixar as telas mais vivas para a apresentação.
- **Contratos:** nenhum. As telas do painel são da área da Franciele (Integrante 5), que precisa ser avisada.
- **Como testar:** abrir `login.html?mock`, errar a senha (tremidinha), entrar com admin@flowstock.com.br / admin (bolinha e números subindo) e clicar em "Expedir agora" (linha sai e aviso verde). Testado com o Playwright nos dados simulados.
- **Uso de IA:** Claude escreveu o HTML, o CSS e o JS das animações e testou no navegador. A barra de capacidade dos veículos ficou de fora, porque a API não manda a carga atual de cada veículo.
- **Pendências:** nenhuma.

## Integrante 5 · Frontend
### 2026-12-03 · #17 · página com JSON simulado
- **O que mudou:** criação da interface seguindo o mockup do grupo, com menu lateral e quatro telas: Painel (resumo, próximo a expedir, ranking e botão de expedir), Materiais (lista, busca por código e filtro por situação), Veículos e Histórico. Cada bloco trata carregamento, erro e lista vazia. A página só consome a API com `fetch` e não recalcula prioridade nem compatibilidade.
- **Arquivos:** `public/index.html`, `public/styles.css`, `public/app.js`, `public/mockApi.js`.
- **Por quê:** entregar a interface antes da API da #3, usando os formatos e os dados combinados na #2.
- **Contratos:** nenhum alterado. Segue as rotas, os campos e o formato de erro `{ error: { code, message } }` da #2. A busca `?id=` aceita objeto ou lista com um item, porque a #2 não fixa o formato. Mensagens próprias para `MATERIAL_NOT_PENDING` e `VEHICLE_NOT_ELIGIBLE`.
- **Como testar:** abrir `public/index.html` direto no navegador (usa o JSON simulado) ou, com o servidor rodando, `http://localhost:3000/?mock`. Expedir 4 vezes: MAT-001 no VEI-001, MAT-002 no VEI-002, MAT-003 no VEI-005 e, na quarta, "Nenhum viável", como na #2. `?mock=offline` mostra o aviso de API fora do ar. Testado também com um servidor Express provisório (fora do repositório) que usa `buildQueue` e `calculateTotalWeight` do Integrante 2: mesma sequência e peso pendente de 18.480 kg.
- **Uso de IA:** Claude escreveu o código a partir do mockup e da #2 e o testou no navegador (Chromium headless), em computador e celular. Foi rejeitado mostrar o "veículo compatível" e o painel de compatibilidade do mockup, porque a API não devolve esses dados e calcular no navegador duplicaria a regra do Integrante 1. A tela de login do mockup ficou de fora: autenticação está fora do escopo no README.
- **Pendências:** na #18, apagar `public/mockApi.js`, a linha que o carrega no `index.html` e a constante `USE_MOCK` do `app.js`.
