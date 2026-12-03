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

## Integrante 3 · Expedição e API

## Integrante 4 · PostgreSQL e SQL

### 2026-12-03 · #13 · schema e dados fictícios
- **O que mudou:** criação das tabelas materials, vehicles e dispatches, do DER e dos dados fictícios. O seed.sql carrega os dados compartilhados da #2; o seed-demo.sql, opcional, acrescenta dados para a apresentação.
- **Arquivos:** `database/schema.sql`, `database/seed.sql`, `database/seed-demo.sql`, `docs/der.md`
- **Por quê:** o banco precisa ser reproduzível e ter os mesmos registros dos mocks e do JSON simulado.
- **Contratos:** seed.sql igual à #2 (6 materiais, 5 veículos, MAT-006 expedido no VEI-004 em 2026-11-28T10:00:00Z). Urgência baixa/media/alta/urgente e estados pending/dispatched e available/busy/maintenance garantidos por CHECK.
- **Como testar:** no pgAdmin, criar o banco flowstock e rodar schema.sql e seed.sql. `SELECT count(*) FROM materials;` retorna 6. Com o seed-demo.sql, retorna 50.
- **Uso de IA:** Claude ajudou a modelar as tabelas, fez o DER e gerou os dados extras com valores realistas de peso e volume. Conferi os dados da #2 e rodei os scripts no meu PostgreSQL.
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
