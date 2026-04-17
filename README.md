# B2B Order Management System (Monorepo)

Professional assessment implementation for a **Senior Backend Role**. This system manages a distributed B2B ordering flow using **NestJS**, **MySQL**, **Docker**, and an **AWS Lambda Orchestrator**.

---

## 🚀 Quick Start (For Examiners)

Follow these steps to lift and verify the entire system:

### 1. Prerequisites
- **Docker & Docker Compose**
- **Node.js v22** (required for Lambda Orchestrator)
- **NPM**

### 2. Infrastructure & APIs (Docker)
From the root directory, you have two ways to start the backend:

**Option A: Detached Mode (Background)**
```bash
docker compose up -d --build
```

**Option B: Interactive Mode (Recommended for testing logs)**
```bash
docker compose up --build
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
Local Endpoint: `http://localhost:3000/dev/orchestrator/create-and-confirm-order`

---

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

## 💎 Senior-Level Features
- **Robust Idempotency:** Managed via SQL-level checks for order confirmation.
- **Atomic Stock Management:** Prevents race conditions using atomic updates.
- **Distributed Tracing:** Global `X-Correlation-Id` propagated across all services.
- **Interactive Swagger Documentation:**
  - Customers: [http://localhost:3001/api/docs](http://localhost:3001/api/docs)
  - Orders: [http://localhost:3002/api/docs](http://localhost:3002/api/docs)

---

## 📂 Project Structure
- `/customers-api`: NestJS service (Port 3001).
- `/orders-api`: NestJS service (Port 3002).
- `/lambda-orchestrator`: Serverless Framework with Node 22 native `fetch`.
- `/db`: Base schema and seed data for MySQL 8.
- `/docs`: Architecture sequence diagrams (Mermaid).
