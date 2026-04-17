# Prueba Técnica – Senior Backend (Node.js + MySQL + Docker + Lambda)

## Objetivo
Construir un sistema mínimo compuesto por dos APIs (Customers y Orders) y un Lambda orquestador. Las APIs deben operar sobre MySQL, estar documentadas y levantarse con Docker Compose. El Lambda se invoca desde Postman/Insomnia (local via serverless-offline + ngrok o desplegado en AWS) y orquesta la creación y confirmación de pedidos, devolviendo un JSON consolidado.

---

## 20 Decisiones Arquitectónicas (Aprobadas)

1.  **Framework Base para las APIs:** NestJS (vs Express puro) para obligar inyección de dependencias y facilitar DDD.
2.  **Interacción con la Base de Datos:** `mysql2/promise` con SQL puro y parametrizado (Repository Pattern) para demostrar competencia en SQL según el requerimiento.
3.  **Estrategia de Eliminación de Clientes:** Hard Delete directo para limpiar lógica de dominio y asegurar consistencia.
4.  **Estructura del Código (DDD):** División por capas: Domain (Entidades), Application (Casos de uso), e Infrastructure (Adaptadores).
5.  **Documentación del Código:** TSDoc en inglés para interfaces y métodos públicos.
6.  **Validación de Datos:** `class-validator` + `class-transformer` con DTOs en NestJS para tipado estricto.
7.  **Manejo de Idempotencia:** Tabla `idempotency_keys` en SQL leída/escrita dentro de transacciones serializables.
8.  **Lógica de Descuento de Stock:** Transacción SQL condicional (`UPDATE ... WHERE stock >= ?`) para evitar condiciones de carrera.
9.  **Paginación:** Basada en Cursor ($O(1)$) para cumplir con la firma del requerimiento y asegurar escalabilidad.
10. **Autenticación Externa:** NestJS Guard validando JWT firmado localmente.
11. **Autenticación Interna (S2S):** Header `Authorization: Bearer SERVICE_TOKEN` validado contra variables de entorno.
12. **Manejo de correlation_id:** Propagación explícita a través de los headers en las llamadas entre servicios.
13. **Arquitectura del Monorepo:** Carpetas raíz independientes unidas por `docker-compose.yml`.
14. **Despliegue de DB Local:** Inicialización vía `/docker-entrypoint-initdb.d/` en la imagen de MySQL.
15. **Comunicación HTTP en Lambda:** API nativa `fetch` de Node 22 para reducir tamaño de paquete y cold starts.
16. **Cancelación de Órdenes:** Reglas de dominio estrictas (10 min para confirmadas) y restauración de stock en transacción ACID.
17. **Gestión de Errores Globales:** `ExceptionFilter` global en NestJS mapeando excepciones de dominio a códigos HTTP.
18. **Pool de Conexiones SQL:** Instanciado una sola vez en el módulo de infraestructura para reciclar conexiones.
19. **Documentación OpenAPI:** Swagger dinámico con `@nestjs/swagger` y script de exportación a `openapi.yaml` estático.
20. **Variables de Entorno:** Validación Fail-Fast al arranque de la aplicación.

---

## Requerimiento Completo

### Entregables (Repositorio GitHub)
1. **Monorepo** con carpetas: `/customers-api`, `/orders-api`, `/lambda-orchestrator`, `/db` (schema.sql y seed.sql), `docker-compose.yml`, `README.md`, `openapi.yaml` por servicio.
2. Ambas APIs y el Lambda en **Node.js + NestJS** (según decisión), autenticación JWT simple, validación, SQL parametrizado.
3. **Lambda orquestador** con Serverless Framework (runtime Node 22). Endpoint HTTP para orquestar pedido.
4. **Documentación OpenAPI 3.0** por servicio.
5. **Scripts NPM:** build, start/dev, migrate, seed, test.

### Caso de uso: Backoffice de Pedidos B2B
*   Operador crea/gestiona clientes (Customers API).
*   Operador gestiona productos y stock (Orders API).
*   Operador crea un pedido para un cliente existente; el sistema valida al cliente en Customers API, verifica stock, calcula totales y crea la orden en estado `CREATED`.
*   Operador confirma el pedido; el sistema cambia a `CONFIRMED` en forma idempotente (`X-Idempotency-Key`).

### Requisitos funcionales por servicio

#### Customers API (puerto 3001)
*   `POST /customers` → crea cliente `{name, email (único), phone}`.
*   `GET /customers/:id` → detalle.
*   `GET /customers?search=&cursor=&limit=` → búsqueda.
*   `PUT /customers/:id / DELETE /customers/:id`.
*   `GET /internal/customers/:id` → requiere `Authorization: Bearer SERVICE_TOKEN`.

#### Orders API (puerto 3002)
*   **Productos:** `POST /products`, `PATCH /products/:id` (precio/stock), `GET /products/:id`, `GET /products?search=&cursor=&limit=`.
*   **Órdenes:**
    *   `POST /orders` → body `{customer_id, items:[{product_id, qty}]}`; valida cliente, verifica stock, crea order (`CREATED`), descuenta stock (transacción).
    *   `GET /orders/:id`.
    *   `GET /orders?status=&from=&to=&cursor=&limit=`.
    *   `POST /orders/:id/confirm` → idempotente con header `X-Idempotency-Key`.
    *   `POST /orders/:id/cancel` → `CREATED` cancela y restaura stock; `CONFIRMED` cancela dentro de 10 min.

#### Lambda Orquestador (HTTP)
*   Endpoint: `POST /orchestrator/create-and-confirm-order`.
*   Recibe: `{customer_id, items[], idempotency_key, correlation_id}`.
*   Flujo: Valida cliente (Customers), crea orden (Orders), confirma orden (Orders) y responde JSON consolidado.

### Base de datos
*   **Customers:** `id, name, email, phone, created_at`.
*   **Products:** `id, sku, name, price_cents, stock, created_at`.
*   **Orders:** `id, customer_id, status (CREATED, CONFIRMED, CANCELED), total_cents, created_at`.
*   **Order_items:** `id, order_id, product_id, qty, unit_price_cents, subtotal_cents`.
*   **Idempotency_keys:** `key, target_type, target_id, status, response_body, created_at, expires_at`.
