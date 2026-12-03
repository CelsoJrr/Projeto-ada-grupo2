# Diagrama entidade-relacionamento (DER) · FlowStock

```mermaid
erDiagram
    MATERIALS ||--o| DISPATCHES : "é expedido em"
    VEHICLES  ||--o{ DISPATCHES : "transporta"

    MATERIALS {
        varchar id PK "MAT-001"
        varchar name
        date arrival_date
        varchar urgency "baixa | media | alta | urgente"
        numeric weight "kg, > 0"
        numeric volume "m³, > 0"
        varchar status "pending | dispatched"
    }
    VEHICLES {
        varchar id PK "VEI-001"
        numeric max_weight "kg, > 0"
        numeric max_volume "m³, > 0"
        varchar status "available | busy | maintenance"
    }
    DISPATCHES {
        serial id PK
        varchar material_id FK "UNIQUE"
        varchar vehicle_id FK
        timestamptz dispatched_at "default now()"
    }
    USERS {
        serial id PK
        varchar name
        varchar email "UNIQUE"
        text password_hash "crypt + bcrypt (pgcrypto)"
        varchar role "operadora | admin"
    }
```

- Um material é expedido no máximo uma vez (`material_id` é `UNIQUE`).
- Um veículo pode aparecer em várias expedições ao longo do histórico.
- `USERS` fica separada: serve só para o login e não se liga às outras tabelas.
- A senha nunca é guardada em texto puro, só o hash (`password_hash`).
