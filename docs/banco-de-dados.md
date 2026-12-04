# Banco de dados · FlowStock

**Integrante 4:** Isadora Militão Neves ([@isadora-cmn](https://github.com/isadora-cmn)) · PostgreSQL e SQL

Esta é a parte do sistema que guarda os dados. Materiais, veículos e o histórico de expedições ficam no PostgreSQL, então nada se perde quando o servidor reinicia.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `database/schema.sql` | Cria as tabelas, as regras (CHECK, UNIQUE) e os índices |
| `database/seed.sql` | Carrega os dados fictícios da issue #2 (6 materiais, 5 veículos, 1 expedição) e os usuários de teste do login |
| `database/seed-demo.sql` | Dados extras para a apresentação (opcional) |
| `src/database/pool.js` | Conexão com o banco, configurada pelo `.env` |
| `src/database/setup.js` | Roda o schema e o seed sem precisar do pgAdmin |
| `src/database/catalogRepository.js` | Lê materiais e veículos |
| `src/database/dispatchRepository.js` | Lê o histórico e grava uma expedição (com transação) |
| `src/database/userRepository.js` | Confere email e senha do login (o hash é comparado dentro do banco) |
| `docs/der.md` | Diagrama entidade-relacionamento |

## Modelo relacional

São 4 tabelas. O desenho completo está no [DER](der.md).

| Tabela | Guarda | Regras importantes |
|---|---|---|
| `materials` | Os materiais | urgência só `baixa`, `media`, `alta` ou `urgente`; peso e volume maiores que zero; status `pending` ou `dispatched` |
| `vehicles` | Os veículos | capacidade maior que zero; status `available`, `busy` ou `maintenance` |
| `dispatches` | O histórico de expedições | `material_id` é `UNIQUE`: um material nunca é expedido duas vezes |
| `users` | Usuários do login | email único; a senha é guardada só como hash (pgcrypto), nunca em texto puro |

Relações:
- Um material tem **no máximo uma** expedição.
- Um veículo pode ter **várias** expedições ao longo do tempo.
- `users` não se liga às outras tabelas.

As regras ficam no próprio banco (CHECK, UNIQUE, chave estrangeira). Assim, mesmo que o código tenha um erro, o banco não aceita um dado inválido.

## Transação com rollback

Expedir um material muda **três coisas**:
1. o material vira `dispatched`;
2. o veículo vira `busy`;
3. o histórico ganha um registro.

Se só uma parte for feita, o sistema fica errado, por exemplo um material expedido com o veículo ainda livre. Por isso a função `saveDispatch` faz tudo **numa transação só**:

```
BEGIN
  UPDATE materials ... WHERE id = $1 AND status = 'pending'
  UPDATE vehicles  ... WHERE id = $1 AND status = 'available'
  se algum UPDATE não mudou nenhuma linha → erro NOT_ELIGIBLE
  INSERT INTO dispatches ...
COMMIT
qualquer erro → ROLLBACK (desfaz tudo)
```

- O `WHERE ... AND status = ...` garante que só muda o que ainda está elegível.
- Se o veículo já está ocupado, o segundo UPDATE não muda nada, dá erro, e o ROLLBACK desfaz o primeiro UPDATE. O material **continua pendente**.
- A conexão é sempre devolvida ao pool no `finally`, com erro ou sem erro.

Resumindo: **ou salva tudo, ou não salva nada.**

## Segurança e formato dos dados

- **Consultas parametrizadas** (`$1`, `$2`): o valor nunca é colado no texto do SQL, o que evita SQL injection.
- **Números:** o PostgreSQL devolve `NUMERIC` como texto, então o repositório converte com `Number()`.
- **Datas:** a data de chegada sai como `'YYYY-MM-DD'` com `to_char`, sem mudar por causa do fuso horário. A data da expedição sai em ISO (`2026-11-28T10:00:00.000Z`).
- **Nomes:** o banco usa `snake_case` (`arrival_date`) e o repositório entrega em `camelCase` (`arrivalDate`), igual ao contrato da issue #2.
- **Senha do banco:** fica só no `.env`, que não vai para o Git. No repositório só existe o `.env.example`, sem senha real.

## Como instalar e rodar o banco

O passo a passo completo está no [README, seção 10](../README.md#10-como-executar). Resumo:

```bash
npm install
cp .env.example .env          # colocar a senha do PostgreSQL em PGPASSWORD
psql -U postgres -c "CREATE DATABASE flowstock"
node src/database/setup.js    # cria as tabelas e carrega os dados
npm test
```

Para voltar o banco ao estado inicial (antes do ensaio e da apresentação), basta rodar `node src/database/setup.js` de novo.

## Testes

- `tests/catalogRepository.test.js`: quantidade de materiais e veículos, números como `Number`, data sem erro de fuso, ID inexistente devolvendo `null`.
- `tests/dispatchRepository.test.js`: expedição válida, material já expedido, veículo ocupado com rollback e os dados continuando no banco depois de reiniciar.
- `tests/userRepository.test.js`: login com a senha certa, senha errada e email inexistente.
- `tests/authRoutes.test.js`: a rota `POST /api/login` devolve 200, 400 (campo vazio) e 401 (dados errados).

Sem `.env`, esses testes são pulados, para não quebrar o `npm test` de quem ainda não instalou o PostgreSQL.

## Sistema online (Render)

O FlowStock está publicado no Render: https://flowstock-mfhp.onrender.com

- O servidor (`flowstock`) e o banco PostgreSQL (`flowstock-db`) ficam no próprio Render. Não precisa de outro serviço de banco.
- Ao iniciar, o Render roda `node src/database/setup.js --demo && npm start`: cria as tabelas, carrega os dados e sobe o servidor.
- A senha do banco fica nas variáveis de ambiente do Render, nunca no repositório.
- **Atualizar o site:** depois do merge na `main`, abrir o serviço no Render e clicar em **Manual Deploy → Deploy latest commit**.
- No plano grátis, o site "dorme" depois de 15 minutos sem uso e leva uns 50 segundos para voltar. Ao voltar, os dados são recarregados do zero.

## Alternativas consideradas

| Alternativa | Por que não usamos |
|---|---|
| Guardar os dados em arquivo JSON | Não tem transação: um erro no meio deixaria os dados pela metade |
| Usar um ORM (Sequelize, Prisma) | Mais uma dependência e esconde o SQL, que é o que o projeto quer mostrar |
| Conferir as regras só no JavaScript | O banco é a última proteção: com CHECK e UNIQUE, um dado errado não entra nem com bug no código |

## Uso de IA

Usei o Claude para escrever as tabelas, os repositórios, o setup e os testes, e para rodar tudo num PostgreSQL de teste antes de subir. Também usei para fazer a tela de login e para publicar o sistema no Render.

- **Aceitei:** guardar a senha com hash usando pgcrypto (sem dependência nova), converter `NUMERIC` com `Number()`, usar `to_char` na data e pular o teste do banco quando não existe `.env`.
- **Conferi:** tirei o ROLLBACK de propósito e o teste falhou, então ele testa a transação de verdade.
- **Rejeitei:** usar ORM, para manter o SQL visível e sem dependência extra.

## Perguntas da defesa

**Como a transação evita material expedido com veículo livre?**
As duas mudanças de estado e o registro no histórico ficam na mesma transação. Se qualquer parte falhar, o ROLLBACK desfaz tudo e nada muda.

**Por que `material_id` é UNIQUE em `dispatches`?**
Para o banco garantir que um material não seja expedido duas vezes (RN08), mesmo se o código errar.

**Por que guardar a senha com hash?**
Se alguém ler o banco, não descobre a senha. Para conferir o login, o banco calcula o hash da senha digitada e compara.

**O login protege a API?**
Não, só a tela. Não tem token nem sessão no servidor, porque ficaria fora do escopo do projeto acadêmico.

**Como o back-end sabe se usa o banco?**
Se o `.env` tem `PGDATABASE`, o `src/app.js` usa os repositórios do PostgreSQL. Sem `.env`, usa dados simulados, para quem ainda não instalou o banco.
