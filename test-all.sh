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
PRODUCT_1=$(echo $PRODUCTS | jq '.[0].id')
PRODUCT_2=$(echo $PRODUCTS | jq '.[1].id')
[ -z "$PRODUCT_1" ] && echo "❌ Products not found." && exit 1
echo "✅ Products Available. Selected ID 1: $PRODUCT_1, ID 2: $PRODUCT_2"

# 4. FULL ORCHESTRATION (Single Item)
echo -e "\n4. [ROUND 1] Orchestration with Single Product..."
IDEMPOTENCY_KEY="idemp-$(date +%s)"
ORCH_RESPONSE=$(curl -s -X POST $LAMBDA_ORCHESTRATOR/orchestrator/create-and-confirm-order \
  -H "Content-Type: application/json" \
  -d "{
    \"customer_id\": $CUSTOMER_ID,
    \"items\": [{\"product_id\": $PRODUCT_1, \"qty\": 1}],
    \"idempotency_key\": \"$IDEMPOTENCY_KEY\"
}")

echo "✅ Lambda Response: $ORCH_RESPONSE"
ORDER_ID=$(echo $ORCH_RESPONSE | grep -o '"order":{"id":[0-9]*' | cut -d: -f3)

# 5. Testing Order Cancellation
echo -e "\n5. Testing Order Cancellation (Business Rule) on Order $ORDER_ID..."
if [ ! -z "$ORDER_ID" ]; then
    CANCEL_RES=$(curl -s -X POST "$ORDER_API/orders/$ORDER_ID/cancel")
    echo "✅ Cancel Response: $CANCEL_RES"
else
    echo "⚠️ Order ID not found from round 1."
fi

# 6. Second Round: Multiple Products
echo -e "\n6. [ROUND 2] Orchestration with Multiple Products..."
IDEMPOTENCY_KEY_2="idemp-multi-$(date +%s)"
ORCH_RESPONSE_MULTI=$(curl -s -X POST $LAMBDA_ORCHESTRATOR/orchestrator/create-and-confirm-order \
  -H "Content-Type: application/json" \
  -d "{
    \"customer_id\": $CUSTOMER_ID,
    \"items\": [
        {\"product_id\": $PRODUCT_1, \"qty\": 2},
        {\"product_id\": $PRODUCT_2, \"qty\": 1}
    ],
    \"idempotency_key\": \"$IDEMPOTENCY_KEY_2\"
}")

echo "✅ Lambda Response: $ORCH_RESPONSE_MULTI"
ORDER_ID_2=$(echo $ORCH_RESPONSE_MULTI | grep -o '"order":{"id":[0-9]*' | cut -d: -f3)

# 7. Final Verification of the Newest Order
echo -e "\n7. Verifying Newest Order ($ORDER_ID_2) directly from Database..."
curl -s "$ORDER_API/orders/$ORDER_ID_2"

echo -e "\n\n✨ REGRESSION TEST FINISHED ✨"
echo "--------------------------------------------------"
