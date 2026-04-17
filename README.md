# B2B Order Management System (Monorepo)

This project is a distributed assessment for a Senior Backend role, implementing a microservices architecture with **NestJS**, **MySQL**, **Docker**, and an **AWS Lambda Orchestrator**.

## 🚀 Architecture Overview

The system consists of:
- **Customers API (Port 3001):** Manages B2B customers.
- **Orders API (Port 3002):** Manages products, stock, and orders.
- **Lambda Orchestrator:** Sequential orchestration of orders (Validation -> Creation -> Confirmation).

### Key Architectural Decisions
1. **DDD Structure:** Separated by Domain, Application, and Infrastructure layers.
2. **Pure SQL:** Uses `mysql2/promise` with parameterized queries (No ORM).
3. **Idempotency:** Implemented via a specialized SQL table and serializable checks.
4. **Atomic Transactions:** Stock management uses `UPDATE ... WHERE stock >= ?` within ACID transactions.
5. **Distributed Tracing:** Every request propagates an `X-Correlation-Id` across the entire system.

---

## 🛠️ Setup and Installation

### Prerequisites
- Docker & Docker Compose
- Node.js (v20 or v22)
- npm

### 1. Database Initialization
The database will be automatically initialized when you run the Docker containers.
- **Schema:** `/db/schema.sql`
- **Seed Data:** `/db/seed.sql`

### 2. Local Deployment with Docker
From the root directory:
```bash
docker-compose build
docker-compose up -d
```
Verity health:
- Customers API: `http://localhost:3001/health`
- Orders API: `http://localhost:3002/health`

### 3. Lambda Local Execution
```bash
cd lambda-orchestrator
npm install
npm run dev # Runs serverless-offline
```
The Lambda will be available at: `http://localhost:3000/dev/orchestrator/create-and-confirm-order`

---

## 📖 API Documentation

Each service exposes an interactive Swagger Documentation:
- **Customers Swagger:** `http://localhost:3001/api/docs`
- **Orders Swagger:** `http://localhost:3002/api/docs`

Static OpenAPI files are located in:
- `customers-api/openapi.yaml`
- `orders-api/openapi.yaml`

---

## 🧪 Testing the Flow

You can use the following cURL example to test the full orchestration:

```bash
curl --request POST \
  --url http://localhost:3000/dev/orchestrator/create-and-confirm-order \
  --header 'Content-Type: application/json' \
  --data '{
	"customer_id": 3,
	"items": [
		{ "product_id": 1, "qty": 2 }
	],
	"idempotency_key": "order-key-123456",
	"correlation_id": "req-999"
}'
```

---

## 📂 Project Structure
```text
.
├── customers-api/       # NestJS Customers Service
├── orders-api/          # NestJS Orders & Products Service
├── lambda-orchestrator/ # Serverless Lambda Functions
├── db/                  # SQL Schema and Seeds
├── docs/                # Architecture Diagrams
└── docker-compose.yml   # Infrastructure Orchestration
```
