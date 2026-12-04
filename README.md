<h1 align="center">
  <img src="docs/logo-titulo.svg" alt="FlowStock" height="56">
</h1>

Sistema de priorização logística e simulação de expedição de materiais industriais.

Projeto integrador do módulo **Fundamentos de JavaScript** (Ada Tech), Atividade Principal 2: um sistema com estruturas de dados.

<p align="center">
  <a href="https://flowstock-mfhp.onrender.com"><b>🚀 Abra aqui o FlowStock online</b></a><br>
  <sub>No primeiro acesso, o site pode levar uns 50 segundos para abrir.</sub>
</p>

**O que é:** uma aplicação web com API que ajuda a logística a decidir **qual material sai primeiro** e **em qual veículo**. Cada material pendente ganha uma pontuação (urgência + dias de espera) e entra numa fila de prioridade feita do zero. O sistema só expede se houver um veículo livre com peso e volume suficientes, e tudo fica salvo no PostgreSQL.

| Tela | O que dá para fazer |
|------|---------------------|
| **Login** | Entrar com email e senha. Dados errados mostram "Email ou senha incorretos". |
| **Painel** | Ver o resumo, o ranking dos pendentes e o próximo da fila. **Expedir agora** envia o material no primeiro veículo compatível; se nenhum servir, ele continua pendente e o sistema avisa, sem alterar nada. |
| **Materiais** | Buscar por código (ex.: `MAT-003`) e filtrar pendentes ou expedidos. |
| **Veículos** | Ver capacidade e situação de cada veículo. **Entrega concluída** libera o veículo ocupado. |
| **Histórico** | Ver as expedições feitas, com data, material e veículo. |

**Ferramentas**

![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-5FA04E?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![pgAdmin](https://img.shields.io/badge/pgAdmin-336791?logo=postgresql&logoColor=white)
![node-postgres](https://img.shields.io/badge/node--postgres-336791?logo=postgresql&logoColor=white)
![dotenv](https://img.shields.io/badge/dotenv-ECD53F?logo=dotenv&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css&logoColor=white)
![Git](https://img.shields.io/badge/Git-F05032?logo=git&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-181717?logo=github&logoColor=white)
![Render](https://img.shields.io/badge/Render-000000?logo=render&logoColor=white)

---

## Sumário

<table><tr><td valign="top">

- [1. Descrição do sistema](#1-descrição-do-sistema)
- [2. Como a prioridade é calculada](#2-como-a-prioridade-é-calculada)
- [3. Arquitetura](#3-arquitetura)
- [4. Estruturas de dados usadas](#4-estruturas-de-dados-usadas)
- [5. Alternativas consideradas](#5-alternativas-consideradas)
- [6. Complexidade (Big O)](#6-complexidade-big-o)
- [7. Recursão](#7-recursão)

</td><td valign="top">

- [8. Testes](#8-testes)
- [9. Regras de negócio principais](#9-regras-de-negócio-principais)
- [10. Como executar](#10-como-executar)
- [11. Equipe e responsabilidades](#11-equipe-e-responsabilidades)
- [12. Fluxo de trabalho no GitHub](#12-fluxo-de-trabalho-no-github)
- [13. Registro de uso de IA](#13-registro-de-uso-de-ia)
- [14. Referência](#14-referência)

</td></tr></table>

---

## 1. Descrição do sistema

Em uma operação industrial, vários materiais aguardam transporte ao mesmo tempo, e nem todos podem sair primeiro. O FlowStock ajuda a decidir **qual material deve ser expedido primeiro**, considerando a urgência e o tempo de espera de cada um, e verifica se existe um **veículo disponível e compatível** (peso e volume) para levá-lo.

Depois do login (email e senha), o sistema:

1. calcula a prioridade de cada material pendente;
2. organiza os materiais em uma fila de prioridade;
3. indica o material de maior prioridade e justifica a pontuação;
4. encontra um veículo compatível;
5. simula a expedição, atualiza os estados e registra o histórico.

**Para quem:** equipes de logística que precisam decidir a ordem de saída de materiais.

### Fora do escopo (evolução futura)

CRUD completo, permissões diferentes por perfil de acesso, otimização de rotas, agrupamento de cargas, gestão completa de estoque e manutenção e dashboard avançado.

O login é simples, de projeto acadêmico: confere email e senha no banco e guarda o usuário no navegador até ele sair. Não há token nem sessão no servidor, então as rotas da API não são protegidas.

---

## 2. Como a prioridade é calculada

```
P = U + 3 × T
```

- **U** (urgência): baixa = 10, média = 20, alta = 30, urgente = 40
- **T**: dias de espera, calculados a partir de uma data de referência comum

Desempate: vence o material mais antigo; se persistir, o menor código.

Disponibilidade e capacidade do veículo **não entram na pontuação**: são restrições de viabilidade.

| Material            | Urgência | Dias | Pontos |
|---------------------|----------|------|--------|
| Rolamento           | Média    | 12   | 56     |
| Componente mecânico | Urgente  | 2    | 46     |
| Peça de reposição   | Alta     | 5    | 45     |
| Equipamento         | Baixa    | 8    | 34     |

> Os pesos da fórmula são ilustrativos e podem ser ajustados pelo grupo.

---

## 3. Arquitetura

```
Navegador (HTML/CSS/JS)
        │  fetch
        ▼
API HTTP (Node.js + Express)
        │
        ▼
Serviços JavaScript (catálogo, prioridade, expedição, relatórios)
        │
        ▼
Repositórios (pg)  ──►  PostgreSQL
```

- A **classificação e a compatibilidade** são feitas em JavaScript, não em SQL.
- O navegador nunca acessa o banco diretamente.
- A API também serve os arquivos estáticos do frontend (evita configurar CORS).

### Estrutura de pastas (planejada)

```
public/       frontend (login.html, index.html, styles.css, app.js)
src/
  materials/  catálogo de materiais
  transport/  veículos e compatibilidade
  priority/   cálculo, fila própria e recursão
  dispatch/   expedição
  reports/    resumos
  database/   conexão e repositórios
  routes/     rotas da API
  app.js
database/     schema.sql e seed.sql
tests/
docs/
.env.example
README.md
```

### API mínima

| Método e rota          | Ação                                                        |
|------------------------|-------------------------------------------------------------|
| `POST /api/login`      | Confere email e senha da tela de login                      |
| `GET /api/materials`   | Lista materiais (`?id=` busca por código)                   |
| `GET /api/vehicles`    | Lista veículos e estados                                    |
| `POST /api/vehicles/:id/release` | Entrega concluída: o veículo ocupado volta a ficar disponível |
| `GET /api/priority`    | Ranking de materiais pendentes com pontuação                |
| `POST /api/dispatch`   | Expede o primeiro material viável                           |
| `GET /api/dispatches`  | Histórico de expedições                                     |
| `GET /api/summary`     | Totais e peso total dos pendentes (calculado recursivamente) |

### Modelo de dados

- **Material:** `{ id, name, arrivalDate, urgency, weight, volume, status }` com status `pending` ou `dispatched`
- **Veículo:** `{ id, maxWeight, maxVolume, status }` com status `available`, `busy` ou `maintenance`
- Unidades: kg e m³; datas em ISO 8601

Tabelas PostgreSQL: `materials`, `vehicles` e `dispatches` (um material tem no máximo uma expedição; um veículo pode ter várias).

---

## 4. Estruturas de dados usadas

| Estrutura | Onde é usada | Por que foi escolhida |
|-----------|--------------|-----------------------|
| **Object** | Representa materiais, veículos, itens da fila e respostas | Agrupa os atributos de cada registro de forma clara |
| **Map** | Índice de materiais por código | Busca por código em O(1) em média, sem percorrer a lista |
| **Array** | Lista de veículos, histórico de expedições, resultados de consultas | Percurso sequencial simples para filtrar veículos compatíveis |
| **Fila de prioridade (feita do zero)** | Ordena os materiais pendentes para expedição | Permite consultar e remover o de maior prioridade sem reordenar a cada consulta |
| **Set** (opcional) | Evitar repetir IDs na mesma rodada de expedição | Verificação de pertencimento em O(1); só entra se for necessário |

### Estrutura feita do zero

A **fila de prioridade** é implementada pelo grupo com **funções e objetos, sem classes**. Internamente usa um array ordenado, mas ele fica encapsulado: quem usa a fila só acessa por `enqueue`, `dequeue`, `peek`, `size`, `isEmpty` e `toArray`. A regra de acesso é "sai primeiro quem tem maior pontuação".

`TODO:` confirmar com o professor se a fila de prioridade atende ao requisito. Plano alternativo: classificar os materiais antes e inseri-los em uma fila FIFO própria.

---

## 5. Alternativas consideradas

| Necessidade | Alternativa | Por que não foi usada |
|-------------|-------------|-----------------------|
| Buscar material por código | Array com `find` | Busca em O(n); o Map resolve em O(1) |
| Fila de prioridade | Heap | Mais eficiente para muitos itens, porém mais complexo para o prazo e o volume de dados do projeto |
| Fila de prioridade | Array ordenado com `sort` a cada consulta | Reordena tudo a cada uso, e não seria uma estrutura própria |
| Fila de prioridade | `ORDER BY` do SQL | Tiraria a lógica do JavaScript e não cumpriria o requisito da estrutura feita do zero |
| Fila | FIFO pura | Não considera a urgência; só serve se os materiais forem classificados antes |
| Evitar expedição duplicada | Set de IDs | Pode duplicar a informação do status e exigir sincronização; o status e a restrição `UNIQUE` do banco já resolvem |
| Soma de pesos | Laço ou `reduce` | Mais simples e sem custo de pilha de chamadas; a recursão foi mantida para atender ao requisito |

---

## 6. Complexidade (Big O)

Sendo **n** o número de materiais e **v** o número de veículos:

| Operação | Custo | Observação |
|----------|-------|------------|
| `Map.get` / `Map.set` | O(1) em média | Depende da implementação por hash |
| Listar ou filtrar materiais | O(n) | Percurso linear |
| Selecionar veículo compatível | O(v) | Percurso linear |
| Fila: `enqueue` | O(n) | Inserção na posição correta, com deslocamento |
| Fila: `dequeue` (remove o maior, via `pop`) | O(1) | Maior elemento fica no final do array |
| Fila: `peek` / `size` / `isEmpty` | O(1) | |
| Fila: `toArray` | O(n) | Copia os itens |
| Construir a fila com n inserções | O(n²) no pior caso | n inserções de O(n) |
| Histórico: adicionar registro | O(1) amortizado | `push` no array |
| Soma recursiva de pesos | O(n) tempo e O(n) espaço | A pilha de chamadas cresce com n |

---

## 7. Recursão

A função `calculateTotalWeight` soma o peso dos materiais pendentes percorrendo o array por índice. O caso base é atingir o fim do array. Ela é usada no resumo (`GET /api/summary`).

`TODO:` anexar o código final e a explicação da pilha de chamadas.

---

## 8. Testes

- Testes com `console.assert` para a fila própria, rodando em silêncio quando tudo passa.
- Casos cobertos: fila vazia, ordem de remoção, empate de pontuação e soma recursiva.
- Testes por módulo para a compatibilidade de veículos e para a expedição.

```bash
npm test                           # roda todos os testes
node tests/priorityQueue.test.js   # só os testes da fila feita do zero
```

---

## 9. Regras de negócio principais

- IDs de materiais e veículos são únicos; peso, volume e capacidades são positivos.
- Só materiais pendentes entram na fila.
- Só veículos disponíveis, fora de manutenção e com capacidade suficiente de peso e volume podem ser escolhidos.
- Um material não pode ser expedido duas vezes.
- A expedição atualiza o material, o veículo e o histórico em uma única transação, com rollback em caso de falha.
- Sem veículo compatível, o material continua pendente e o próximo é avaliado. Se nenhum for viável, o sistema informa sem alterar o banco.
- Depois da expedição, o veículo fica ocupado até alguém clicar em "Entrega concluída" na tela de Veículos. Só veículo ocupado pode ser liberado; o em manutenção não.

---

## 10. Como executar

Precisa do **Node.js 18+** e do **PostgreSQL** instalados.

```bash
# 1. Instalar as dependências
npm install

# 2. Configurar as variáveis de ambiente
cp .env.example .env
#    Abra o .env e coloque a senha do seu PostgreSQL em PGPASSWORD

# 3. Criar o banco (uma vez só), pelo pgAdmin ou pelo terminal
psql -U postgres -c "CREATE DATABASE flowstock"

# 4. Criar as tabelas e carregar os dados fictícios
node src/database/setup.js          # dados da issue #2 (6 materiais e 5 veículos)
node src/database/setup.js --demo   # opcional: mais dados para a apresentação

# 5. Rodar os testes e iniciar o servidor
npm test
npm start
```

Sem o terminal, dá para fazer os passos 3 e 4 no pgAdmin: crie o banco `flowstock`, abra o Query Tool e rode `database/schema.sql` e depois `database/seed.sql`.

Ao abrir http://localhost:3000, a tela de login aparece primeiro. Usuários de teste (fictícios): `admin@flowstock.com.br` / `admin` e `carla.lima@flowstock.com.br` / `123456`.

Os testes que usam o banco (`tests/catalogRepository.test.js`) são pulados quando não existe `.env`, para não quebrar o `npm test` de quem ainda não configurou o PostgreSQL.

Não versionar credenciais: o arquivo `.env` fica no `.gitignore`. Só o `.env.example`, sem senha real, vai para o Git.

---

## 11. Equipe e responsabilidades

| Integrante | Módulo | Entregas principais |
|------------|--------|---------------------|
| [Celso Junior](https://github.com/CelsoJrr) | **1. Materiais e transporte** | Catálogo, busca por código com Map, seleção de veículo, rotas `GET /api/materials` e `GET /api/vehicles` |
| [Eduardo Padilha](https://github.com/Jet-black999) | **2. Priorização e fila** | Cálculo de pontuação, fila própria sem classes, função recursiva, testes `console.assert`, Big O |
| [Ana Maciel](https://github.com/Ana-Maciel-Say) | **3. Expedição e API** | Servidor, rotas de expedição, histórico e resumo, relatórios |
| [Isadora Militão Neves](https://github.com/isadora-cmn) | **4. Banco de dados** | Modelagem PostgreSQL, `schema.sql`, `seed.sql`, consultas parametrizadas, transação de expedição, tela de login (`login.html` e rota `POST /api/login`) |
| [Franciele Neves](https://github.com/francielleneves) | **5. Frontend** | Página com listas, busca, ranking, botão de expedir e histórico, consumindo a API |

Todos escrevem a seção do README sobre o próprio módulo, revisam Pull Requests e participam da defesa oral.

### Banco de dados (Integrante 4)

Modelo relacional, transação com rollback e como instalar e rodar o banco: [docs/banco-de-dados.md](docs/banco-de-dados.md)

---

## 12. Fluxo de trabalho no GitHub

- Cada integrante faz commits com a **própria conta**, pequenos e frequentes, com mensagens que dizem o que mudou.
- Fluxo: issue, branch de tarefa, commits, Pull Request, revisão por um colega e merge na `main`.
- Revisões sugeridas: 1 ↔ 2, 3 ↔ 4; o 5 revisa os contratos da API com o 3.
- Evitar um único commit grande no final e evitar que uma pessoa suba o código de todos.

---

## 13. Registro de uso de IA

`TODO:` o grupo deve preencher com honestidade. Se a IA não foi usada, declarar.

| Onde foi usada | O que foi aceito | O que foi rejeitado e por quê |  
|----------------|------------------|-------------------------------|
| Banco de dados (Isadora) | Tabelas, repositórios, setup e testes; senha com hash usando pgcrypto ([detalhes](docs/banco-de-dados.md#uso-de-ia)) | ORM, para manter o SQL visível e sem dependência extra |
| `TODO` | `TODO` | `TODO` |

---

## 14. Referência

Ada Tech, *Projeto Integrador, Atividade Principal 2: Um sistema com estruturas de dados*, módulo Fundamentos de JavaScript.
