# B2B Order Management System (Monorepo)

Professional assessment implementation for a **Senior Backend Role**. This system manages a distributed B2B ordering flow using **NestJS**, **MySQL**, **Docker**, and an **AWS Lambda Orchestrator**.

---

## 🚀 Quick Start (For Examiners)

This system is "production-ready" for evaluation. Follow these steps to lift and verify the entire architecture locally:

### 1. Prerequisites
- **Docker & Docker Compose** (Ensure Docker Desktop is running)
- **Node.js v18.x** (Strictly required for compatibility with Serverless Framework v3)
- **NPM**

### 2. Environment Variables (.env)
The system is pre-configured with default values in the `docker-compose.yml` and `serverless.yml` files for a seamless "plug & play" experience.
- `CUSTOMERS_API_URL`: `http://localhost:3001`
- `ORDERS_API_URL`: `http://localhost:3002`
- `SERVICE_TOKEN`: `super-secret-token` (Used by Lambda to securely authenticate against internal endpoints)
- `DATABASE_URL`: `mysql://testuser:testpass@b2b_mysql:3306/b2b_orders`

### 3. Infrastructure & APIs (Docker)
From the root directory, start the database, Customers API, and Orders API depending on your OS:

**For macOS / Linux:**
```bash
export PATH=$PATH:/usr/local/bin && docker compose up -d --build
```

**For Windows (PowerShell / CMD):**
```bash
docker-compose up -d --build
```

> [!IMPORTANT]
> MySQL might take up to 10-15 seconds to fully initialize the schema and seed data on the first run. 

### 3. Verify System Health
Once the containers are running, verify the APIs are responsive:
```bash
# Customers API Health
curl http://localhost:3001/health

# Orders API Health
curl http://localhost:3002/health
```

### 4. Lambda Orchestrator (Local)
The orchestrator runs outside Docker to simulate a Serverless environment:
```bash
cd lambda-orchestrator
npm install
npm run dev
```
> [!TIP]
> The Lambda simulated server will run on `http://localhost:3000` and use `3003` internally. Leave this terminal open.

### 5. 🤖 Run the Automated Test Suite
We built an automated script that tests the **entire architectural flow**, orchestrates orders, handles Idempotency, and tests the Cancellation Business Rules. 

## 🧪 Step-by-Step Business Flow Test

Use these `cURL` commands to verify the full flow:

### Step 1: Create a Customer
```bash
curl -X POST http://localhost:3001/customers \
  -H "Content-Type: application/json" \
  -d '{"name": "ACME Corp", "email": "ops@acme.com", "phone": "+1 555-001"}'
```

### Step 2: Search for Products (Verify Seed Data)
```bash
curl "http://localhost:3002/products?search=Mouse"
```

### Step 3: Run Full Orchestration
Execute the Lambda to validate customer, create order, and confirm it:
```bash
curl -X POST http://localhost:3000/dev/orchestrator/create-and-confirm-order \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id": 1,
    "items": [
        { "product_id": 1, "qty": 5 }
    ],
    "idempotency_key": "unique-key-001",
    "correlation_id": "req-trail-xyz"
}'
```

---

## 💎   Features
- **Robust Idempotency:** Managed via SQL-level checks for order confirmation.
- **Atomic Stock Management:** Prevents race conditions using atomic updates.
- **Distributed Tracing:** Global `X-Correlation-Id` propagated across all services.
- **Interactive Swagger Documentation:**
  - Customers: [http://localhost:3001/api/docs](http://localhost:3001/api/docs)
  - Orders: [http://localhost:3002/api/docs](http://localhost:3002/api/docs)

---

## 📂 Project Structure
- `/customers-api`: Clean Architecture NestJS microservice.
- `/orders-api`: Clean Architecture NestJS microservice.
- `/lambda-orchestrator`: Serverless Framework Handler.
- `/db`: Base schema and seed payload for MySQL 8.
- `/docs`: Architecture sequence diagrams.
