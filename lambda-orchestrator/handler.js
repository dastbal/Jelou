/**
 * Lambda Orchestrator - Node 22 (Native Fetch)
 */

module.exports.orchestrateOrder = async (event) => {
  const correlationId = event.headers['x-correlation-id'] || `lambda-${Date.now()}`;
  console.log(`[ORCHESTRATOR][${correlationId}] Starting orchestration...`);

  try {
    const body = JSON.parse(event.body);
    const { customer_id, items, idempotency_key } = body;

    const customersApiUrl = process.env.CUSTOMERS_API_URL;
    const ordersApiUrl = process.env.ORDERS_API_URL;
    const serviceToken = process.env.SERVICE_TOKEN;

    const authHeader = {
      'Authorization': `Bearer ${serviceToken}`,
      'Content-Type': 'application/json',
      'X-Correlation-Id': correlationId
    };

    // 1. Validate Customer (Internal Endpoint)
    console.log(`[ORCHESTRATOR][${correlationId}] Validating customer ${customer_id}...`);
    const customerRes = await fetch(`${customersApiUrl}/internal/customers/${customer_id}`, {
      headers: authHeader
    });

    if (!customerRes.ok) {
        const error = await customerRes.json();
        return {
            statusCode: customerRes.status,
            body: JSON.stringify({ success: false, correlationId, message: 'Customer validation failed', error })
        };
    }
    const customer = await customerRes.json();

    // 2. Create Order
    console.log(`[ORCHESTRATOR][${correlationId}] Creating order for customer ${customer_id}...`);
    const orderCreateRes = await fetch(`${ordersApiUrl}/orders`, {
      method: 'POST',
      headers: authHeader,
      body: JSON.stringify({ customer_id, items })
    });

    if (!orderCreateRes.ok) {
        const error = await orderCreateRes.json();
        return {
            statusCode: orderCreateRes.status,
            body: JSON.stringify({ success: false, correlationId, message: 'Order creation failed', error })
        };
    }
    const orderCreated = await orderCreateRes.json();

    // 3. Confirm Order (Idempotent)
    console.log(`[ORCHESTRATOR][${correlationId}] Confirming order ${orderCreated.id} with key ${idempotency_key}...`);
    const orderConfirmRes = await fetch(`${ordersApiUrl}/orders/${orderCreated.id}/confirm`, {
      method: 'POST',
      headers: {
        ...authHeader,
        'X-Idempotency-Key': idempotency_key
      }
    });

    if (!orderConfirmRes.ok) {
        const error = await orderConfirmRes.json();
        return {
            statusCode: orderConfirmRes.status,
            body: JSON.stringify({ success: false, correlationId, message: 'Order confirmation failed', error })
        };
    }
    const orderConfirmed = await orderConfirmRes.json();

    // 4. Return Consolidated Response
    return {
      statusCode: 201,
      body: JSON.stringify({
        success: true,
        correlationId,
        data: {
          customer,
          order: orderConfirmed
        }
      })
    };

  } catch (err) {
    console.error(`[ORCHESTRATOR][${correlationId}] Fatal error:`, err);
    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        correlationId,
        message: 'Internal Orchestrator Error',
        error: err.message
      })
    };
  }
};
