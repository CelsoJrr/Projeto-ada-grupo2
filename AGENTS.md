# Regras para assistentes de IA · FlowStock

Estas regras valem para qualquer IA usada pelo grupo. Cinco pessoas trabalham em paralelo, cada uma com a sua IA: siga o combinado para as partes se encaixarem.

## 1. Antes de escrever código

1. Pergunte à pessoa **qual integrante ela é** e **em qual issue vai trabalhar**, se ela ainda não disse.
2. Leia o `README.md`, o `documentacao.md`, o `docs/api.md` (quando existir) e a issue inteira (`gh issue view <número>`). Se não tiver acesso a algum deles, peça para a pessoa colar o texto. Não invente o conteúdo.
3. Leia a issue [#2](https://github.com/CelsoJrr/Projeto-ada-grupo2/issues/2), com os comentários (`gh issue view 2 --comments`). Ela define os formatos, nomes de funções, erros e dados de exemplo. A decisão registrada lá vale mais que qualquer suposição sua.
4. Confira o "Depende de" da issue. Se a dependência não estiver na `main`, avise e use dados simulados que sigam o contrato.
5. Atualize a `main` antes de criar a branch.

## 2. Quem cuida de quê

| Integrante | GitHub | Área | Pastas e arquivos | Revisor |
|---|---|---|---|---|
| 1 | `CelsoJrr` | Materiais e transporte | `src/materials/`, `src/transport/`, `src/routes/catalogRoutes.js` | 2 |
| 2 | `Jet-black999` | Priorização e fila | `src/priority/` | 1 |
| 3 | `Ana-Maciel-Say` | Expedição e API | `src/app.js`, `src/dispatch/`, `src/reports/`, `src/routes/dispatchRoutes.js`, `src/shared/`, `docs/api.md` | 4 |
| 4 | `isadora-cmn` | PostgreSQL e SQL | `src/database/`, `database/` | 3 |
| 5 | `francielleneves` | Frontend | `public/` | 3 |

- Altere **somente** os arquivos da área da pessoa e os pedidos pela issue. Cada módulo tem os seus testes em `tests/`.
- Precisa mudar algo de outra área? Não mude: descreva o problema para a pessoa levar ao dono.
- Antes de mexer em arquivo compartilhado (`package.json`, `src/app.js`, `.gitignore`), peça para a pessoa avisar o grupo.
- Mudança em contrato (nome de função, formato de objeto ou de resposta) exige aviso ao grupo **antes**.

## 3. Padrões do código

- Node.js 18 ou mais novo, CommonJS (`require` / `module.exports`), **sem classes**.
- Frontend sem framework.
- Nomes claros; comentário onde o código não for óbvio.
- A fila de prioridade é feita do zero e a soma de pesos é recursiva: são exigências acadêmicas, não troque por biblioteca, `sort` ou `reduce`.
- Testes com `console.assert`, silenciosos quando passam.
- Não adicione dependências que a issue não pede.
- Nunca coloque `.env`, senha ou credencial no repositório.
- A pessoa precisa explicar o código na defesa oral: prefira a solução simples e explique o que fez.

## 4. Git

- Uma branch por issue, com o nome indicado no fim dela.
- Nunca faça commit direto na `main`.
- Commits pequenos, na conta da própria pessoa, com mensagem curta em português: `adiciona validação de material`.
- Pull Request com `Closes #número` na descrição. Merge só depois da revisão aprovada.
- Não use `push --force` nem apague trabalho de outra pessoa.

## 5. Registro obrigatório em `documentacao.md`

**Toda alteração no projeto é registrada no mesmo commit que a faz.** Uma tarefa não está pronta sem o registro.

- Escreva na seção do integrante, **no fim dela**. Mudanças feitas pelo grupo todo vão em "Coletivo".
- Não edite nem apague registros antigos. Para corrigir, adicione um novo.
- Registre só o que foi feito de verdade. Se não testou, escreva "não testado".
- Em conflito de merge neste arquivo, **mantenha os registros dos dois lados**.

Modelo:

```markdown
### AAAA-MM-DD · #número · título curto
- **O que mudou:**
- **Arquivos:**
- **Por quê:**
- **Contratos:** nenhum | o que mudou e quem foi avisado
- **Como testar:**
- **Uso de IA:** ferramenta, onde ajudou, o que foi rejeitado e por quê
- **Pendências:** nenhuma | o que falta
```
