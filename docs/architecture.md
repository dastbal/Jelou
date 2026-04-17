# Architecture Diagrams

## Order Orchestration Sequence

```mermaid
sequenceDiagram
    participant P as Client (Postman/Insomnia)
    participant L as Lambda Orchestrator
    participant C as Customers API
    participant O as Orders API
    participant DB as MySQL Database

    P->>L: POST /orchestrate (customer_id, items, idempotency_key)
    Note over L: Generate Correlation ID
    L->>C: GET /internal/customers/:id (Validation)
    C->>DB: SELECT * FROM customers
    DB-->>C: Customer Data
    C-->>L: 200 OK (Customer Entity)
    L->>O: POST /orders (Create Order)
    O->>DB: TRANSACTION: UPDATE stock & INSERT order
    DB-->>O: Success
    O-->>L: 201 Created (Order ID)
    L->>O: POST /orders/:id/confirm (X-Idempotency-Key)
    O->>DB: Check Idempotency Key
    O->>DB: UPDATE orders SET status = CONFIRMED
    DB-->>O: Success
    O-->>L: 200 OK (Confirmed Order)
    L-->>P: 201 Created (Consolidated JSON)
```

## Database Schema Model

```mermaid
erDiagram
    CUSTOMERS ||--o{ ORDERS : places
    PRODUCTS ||--o{ ORDER_ITEMS : contains
    ORDERS ||--|{ ORDER_ITEMS : has
    IDEMPOTENCY_KEYS ||--o| ORDERS : tracks

    CUSTOMERS {
        int id PK
        string name
        string email
        string phone
    }

    PRODUCTS {
        int id PK
        string sku
        string name
        int price_cents
        int stock
    }

    ORDERS {
        int id PK
        int customer_id FK
        enum status
        int total_cents
    }

    ORDER_ITEMS {
        int id PK
        int order_id FK
        int product_id FK
        int qty
        int unit_price_cents
    }
```
