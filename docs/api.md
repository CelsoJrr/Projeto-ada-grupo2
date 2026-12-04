# Contrato da API · FlowStock

Baseado nas decisões registradas na issue `#2` e no esqueleto da issue `#3`.

## Convenções gerais

- **Formato das respostas:** JSON (`Content-Type: application/json`)
- **Unidades:** peso em `kg` e volume em `m³`
- **Datas:**
  - `arrivalDate`: `'YYYY-MM-DD'`
  - `dispatchedAt`: ISO 8601 (`'YYYY-MM-DDTHH:mm:ss.sssZ'`)
- **IDs:** texto com zeros à esquerda (`MAT-001`, `VEI-001`)
- **Urgências:** `'baixa'` (10), `'media'` (20), `'alta'` (30), `'urgente'` (40)
- **Status de material:** `'pending'` | `'dispatched'`
- **Status de veículo:** `'available'` | `'busy'` | `'maintenance'`
- **Códigos HTTP:** `200`, `201` (expedição criada), `404` (não encontrado), `500` (erro interno)
- **Formato padrão de erro:**

```json
{
  "error": {
    "code": "MATERIAL_NOT_FOUND",
    "message": "Material não encontrado"
  }
}
```

---

## Rotas

### `GET /api/health`

Verifica se o servidor está no ar.

**Resposta `200`:**

```json
{ "ok": true }
```

---

### `POST /api/login`

Confere email e senha da tela de login na tabela `users`. A senha é comparada com hash dentro do PostgreSQL (`crypt`).
Não cria token nem sessão: a tela guarda o usuário no `sessionStorage` do navegador.

**Corpo:**

```json
{ "email": "carla.lima@flowstock.com.br", "password": "123456" }
```

**Resposta `200`:** o usuário, sem a senha.

```json
{ "id": 2, "name": "Carla Lima", "email": "carla.lima@flowstock.com.br", "role": "operadora" }
```

**Erros:**

| Status | `code` | Quando |
|---|---|---|
| `400` | `INVALID_LOGIN_DATA` | Email ou senha vazios |
| `401` | `INVALID_CREDENTIALS` | Email ou senha incorretos (a mesma mensagem para os dois, para não revelar qual existe) |

---

### `GET /api/materials`

Lista todos os materiais ou busca um material pelo parâmetro `?id=`.

**Resposta `200` (listagem):**

```json
[
  {
    "id": "MAT-001",
    "name": "Rolamento",
    "arrivalDate": "2026-11-22",
    "urgency": "media",
    "weight": 120,
    "volume": 0.5,
    "status": "pending"
  }
]
```

**`GET /api/materials?id=MAT-999` — Resposta `404`:**

```json
{
  "error": {
    "code": "MATERIAL_NOT_FOUND",
    "message": "Material não encontrado"
  }
}
```

---

### `GET /api/vehicles`

Lista os veículos e seus estados atuais.

**Resposta `200`:**

```json
[
  {
    "id": "VEI-001",
    "maxWeight": 1000,
    "maxVolume": 4,
    "status": "available"
  }
]
```

---

### `POST /api/vehicles/:id/release`

Entrega concluída: o veículo ocupado (`busy`) volta a ficar disponível (`available`) e pode levar outro material.

**Resposta `200`:** o veículo atualizado.

```json
{
  "id": "VEI-004",
  "maxWeight": 5000,
  "maxVolume": 20,
  "status": "available"
}
```

**Erros:**

| Status | `code` | Quando |
|---|---|---|
| `404` | `VEHICLE_NOT_FOUND` | O veículo não existe |
| `409` | `VEHICLE_NOT_BUSY` | O veículo não está ocupado (já livre ou em manutenção) |

---

### `GET /api/priority`

Retorna o ranking dos materiais pendentes com o detalhamento da pontuação (`P = U + 3 × T`).

**Resposta `200`:**

```json
{
  "referenceDate": "2026-12-04",
  "items": [
    {
      "position": 1,
      "id": "MAT-005",
      "name": "Prensa hidráulica",
      "urgency": "alta",
      "waitingDays": 14,
      "urgencyPoints": 30,
      "score": 72
    }
  ]
}
```

---

### `POST /api/dispatch`

Simula a expedição do primeiro material viável na fila de prioridade.

**Resposta `201` (quando expede):**

```json
{
  "dispatched": true,
  "material": {
    "id": "MAT-001",
    "name": "Rolamento",
    "arrivalDate": "2026-11-22",
    "urgency": "media",
    "weight": 120,
    "volume": 0.5,
    "status": "dispatched"
  },
  "vehicle": {
    "id": "VEI-001",
    "maxWeight": 1000,
    "maxVolume": 4,
    "status": "busy"
  },
  "dispatch": {
    "id": 2,
    "materialId": "MAT-001",
    "vehicleId": "VEI-001",
    "dispatchedAt": "2026-12-04T13:00:00.000Z"
  },
  "skipped": [
    {
      "id": "MAT-005",
      "reason": "NO_COMPATIBLE_VEHICLE"
    }
  ]
}
```

**Resposta `200` (quando nenhum material é viável — RN12):**

```json
{
  "dispatched": false,
  "reason": "NO_VIABLE_MATERIAL",
  "message": "Nenhum material pendente tem veículo compatível disponível",
  "skipped": [
    {
      "id": "MAT-005",
      "reason": "NO_COMPATIBLE_VEHICLE"
    },
    {
      "id": "MAT-004",
      "reason": "NO_COMPATIBLE_VEHICLE"
    }
  ]
}
```

---

### `GET /api/dispatches`

Retorna o histórico persistido de expedições.

**Resposta `200`:**

```json
[
  {
    "id": 1,
    "materialId": "MAT-006",
    "materialName": "Painel elétrico",
    "vehicleId": "VEI-004",
    "dispatchedAt": "2026-11-28T10:00:00.000Z"
  }
]
```

---

### `GET /api/summary`

Retorna os totais de materiais, veículos disponíveis e peso total recursivo dos pendentes.

**Resposta `200`:**

```json
{
  "pendingCount": 5,
  "dispatchedCount": 1,
  "availableVehicles": 3,
  "pendingTotalWeight": 18480
}
```
