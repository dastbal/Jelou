#!/bin/bash

# Configuration
CUSTOMER_API="http://localhost:3001"
ORDER_API="http://localhost:3002"
LAMBDA_ORCHESTRATOR="http://localhost:3000/dev"

echo "--------------------------------------------------"
echo "🚀 B2B ORDER SYSTEM - FULL REGRESSION TEST"
echo "--------------------------------------------------"

# 1. Health Checks
echo "1. Checking System Health..."
curl -s $CUSTOMER_API/health | grep -qi "ok" && echo "✅ Customers API: UP" || echo "❌ Customers API: DOWN"
curl -s $ORDER_API/health | grep -qi "ok" && echo "✅ Orders API: UP" || echo "❌ Orders API: DOWN"

# 2. Create Customer
echo -e "\n2. Creating/Verifying Customer..."
EMAIL="test-$(date +%s)@example.com"
RESPONSE=$(curl -s -X POST $CUSTOMER_API/customers \
  -H "Content-Type: application/json" \
  -d "{\"name\": \"Test Corp\", \"email\": \"$EMAIL\", \"phone\": \"+1-555\"}")

CUSTOMER_ID=$(echo $RESPONSE | grep -o '"id":[0-9]*' | cut -d: -f2)
[ -z "$CUSTOMER_ID" ] && echo "❌ Error creating customer: $RESPONSE" && exit 1
echo "✅ Customer Created! ID: $CUSTOMER_ID"

# 3. Product Inventory
echo -e "\n3. Checking Product Inventory..."
PRODUCTS=$(curl -s "$ORDER_API/products?limit=5")
PRODUCT_ID=$(echo $PRODUCTS | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
[ -z "$PRODUCT_ID" ] && echo "❌ Products not found." && exit 1
echo "✅ Product List OK. Selected Product ID: $PRODUCT_ID"

# 4. FULL ORCHESTRATION (The Heavy Flow)
echo -e "\n4. Creating & Confirming Order via Lambda Orchestrator..."
IDEMPOTENCY_KEY="idemp-$(date +%s)"
ORCH_RESPONSE=$(curl -s -X POST $LAMBDA_ORCHESTRATOR/orchestrator/create-and-confirm-order \
  -H "Content-Type: application/json" \
  -d "{
    \"customer_id\": $CUSTOMER_ID,
    \"items\": [{\"product_id\": $PRODUCT_ID, \"qty\": 1}],
    \"idempotency_key\": \"$IDEMPOTENCY_KEY\"
}")

if [ -z "$ORCH_RESPONSE" ]; then
    echo "❌ Lambda Orchestrator returned EMPTY. Is 'serverless offline' running on port 3000?"
else
    echo "✅ Lambda Response: $ORCH_RESPONSE"
fi

# 5. Get and Cancel Order
echo -e "\n5. Testing Order Cancellation (Business Rule)..."
# Get the last order ID from the list
ORDER_ID=$(curl -s "$ORDER_API/orders?limit=1" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)

if [ ! -z "$ORDER_ID" ]; then
    echo "Found Order ID: $ORDER_ID. Attempting cancellation..."
    CANCEL_RES=$(curl -s -X POST "$ORDER_API/orders/$ORDER_ID/cancel")
    echo "✅ Cancel Response: $CANCEL_RES"
else
    echo "⚠️ No orders found to cancel."
fi

# 6. Final Summary
echo -e "\n6. Final Orders Snapshot:"
curl -s "$ORDER_API/orders?limit=3"

echo -e "\n✨ REGRESSION TEST FINISHED ✨"
echo "--------------------------------------------------"
