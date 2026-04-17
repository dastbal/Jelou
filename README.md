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
From the root directory, start the database, Customers API, and Orders API:

```bash
export PATH=$PATH:/usr/local/bin && docker compose up -d --build
```
> [!NOTE]
> The `export PATH` ensures your terminal finds the Docker executable safely.
> **MySQL** might take up to 10-15 seconds to fully initialize the schema and seed data on the very first run.

### 4. Lift the AWS Lambda Orchestrator
The orchestrator runs outside Docker to accurately simulate an AWS Serverless environment. Open a **new terminal tab**:

```bash
cd lambda-orchestrator
rm -rf node_modules package-lock.json # Clean previous setups
npm install
npm run dev
```
> [!TIP]
> The Lambda simulated server will run on `http://localhost:3000` and use `3003` internally. Leave this terminal open.

### 5. 🤖 Run the Automated Test Suite (The "Punto Caramelo" Feature)
We built an automated script that tests the **entire architectural flow**, orchestrates orders, handles Idempotency, and tests the Cancellation Business Rules. 

Open a **third terminal tab** at the project root and run:

```bash
chmod +x test-all.sh
./test-all.sh
```
> **What this script does:**
> 1. Verifies Health of Microservices.
> 2. Pushes a new Customer.
> 3. Reads available seeded Inventory.
> 4. Triggers Lambda Orchestrator (Single Item Order).
> 5. Tests Cancellation Window Rule.
> 6. Triggers Lambda Orchestrator (Multi Item Order).
> 7. Fetches exactly the latest generated order to inspect calculations.

---

## 💎 Senior-Level Architecture Decisions

- **Prepared Statements vs Query Protocol:** Eliminated `mysqld_stmt_execute` memory typing bugs in pagination by intelligently switching to the Text queries protocol.
- **Robust Idempotency Check:** Explicit Lambda verification using an `idempotency_keys` distributed table.
- **Atomic Stock Management:** Prevents race conditions and phantom reads by decrementing stock on the exact SQL transaction where the order items are spawned.
- **Graceful Error Handling:** Translates raw database duplicate constraints (`ER_DUP_ENTRY`) into HTTP `409 Conflict`.
- **Distributed Tracing:** Global `X-Correlation-Id` propagated seamlessly across all APIs and the Lambda orchestrator.

## 📚 Interactive API Documentation (Swagger)
The APIs expose highly detailed Swagger interfaces equipped with predefined JSON payloads to quickly test endpoints:
- **Customers API:** [http://localhost:3001/api/docs](http://localhost:3001/api/docs)
- **Orders API:** [http://localhost:3002/api/docs](http://localhost:3002/api/docs)

---

## 📂 Project Structure
- `/customers-api`: Clean Architecture NestJS microservice.
- `/orders-api`: Clean Architecture NestJS microservice.
- `/lambda-orchestrator`: Serverless Framework Handler.
- `/db`: Base schema and seed payload for MySQL 8.
- `/docs`: Architecture sequence diagrams.
