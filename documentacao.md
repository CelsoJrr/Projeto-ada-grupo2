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

## Integrante 3 · Expedição e API

## Integrante 4 · PostgreSQL e SQL

## Integrante 5 · Frontend
