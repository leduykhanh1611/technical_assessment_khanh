#!/bin/bash
# Webhook Testing Script for Linux/Mac/Git Bash
# Usage: ./test-webhooks.sh

API_KEY="ac360cada3e9cdfcd034251bebef81657f013474ac9b3432d6527d8dacd258bb"  # Your API key from .env
BASE_URL="http://localhost:3000"

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
GRAY='\033[0;90m'
NC='\033[0m' # No Color

echo -e "${CYAN}🚀 Webhook Testing Script${NC}"
echo -e "${CYAN}================================${NC}"
echo ""

# Test if service is running
echo -e "${YELLOW}📡 Checking if service is running...${NC}"
if curl -s -f "$BASE_URL/health" > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Service is running!${NC}"
    echo ""
else
    echo -e "${RED}❌ Service is not running. Please start it with: npm run start:dev${NC}"
    exit 1
fi

# Test 1: GitHub Push Event
echo -e "${CYAN}Test 1: GitHub Push Event${NC}"
RESPONSE=$(curl -s -X POST "$BASE_URL/webhooks" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $API_KEY" \
  -d '{
    "source": "github",
    "event": "push",
    "payload": {
      "ref": "refs/heads/main",
      "commits": [{"sha": "abc123", "message": "Test commit"}],
      "repository": {"full_name": "user/repo"},
      "sender": {"login": "testuser"}
    }
  }')
ID=$(echo $RESPONSE | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
MESSAGE=$(echo $RESPONSE | grep -o '"message":"[^"]*"' | head -1 | sed 's/"message":"//;s/"//')
echo -e "${GREEN}✅ Status: $MESSAGE${NC}"
echo -e "${GRAY}   ID: $ID${NC}"
echo ""

# Test 2: Stripe Payment
echo -e "${CYAN}Test 2: Stripe Payment Intent${NC}"
RESPONSE=$(curl -s -X POST "$BASE_URL/webhooks" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $API_KEY" \
  -d '{
    "source": "stripe",
    "event": "payment_intent.succeeded",
    "payload": {
      "id": "pi_test_123",
      "amount": 5000,
      "currency": "usd",
      "customer": "cus_test_123"
    }
  }')
MESSAGE=$(echo $RESPONSE | grep -o '"message":"[^"]*"' | head -1 | sed 's/"message":"//;s/"//')
ID=$(echo $RESPONSE | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
echo -e "${GREEN}✅ Status: $MESSAGE${NC}"
echo -e "${GRAY}   ID: $ID${NC}"
echo ""

# Test 3: Slack Message
echo -e "${CYAN}Test 3: Slack Message Posted${NC}"
RESPONSE=$(curl -s -X POST "$BASE_URL/webhooks" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $API_KEY" \
  -d '{
    "source": "slack",
    "event": "message.posted",
    "payload": {
      "channel": "general",
      "user": "U123456",
      "text": "Hello from test script!",
      "team": "T123456"
    }
  }')
MESSAGE=$(echo $RESPONSE | grep -o '"message":"[^"]*"' | head -1 | sed 's/"message":"//;s/"//')
ID=$(echo $RESPONSE | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
echo -e "${GREEN}✅ Status: $MESSAGE${NC}"
echo -e "${GRAY}   ID: $ID${NC}"
echo ""

# Test 4: Custom Source
echo -e "${CYAN}Test 4: Custom Webhook Source${NC}"
RESPONSE=$(curl -s -X POST "$BASE_URL/webhooks" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $API_KEY" \
  -d '{
    "source": "custom-service",
    "event": "user.registered",
    "payload": {
      "userId": "12345",
      "email": "test@example.com",
      "timestamp": "'"$(date -u +%Y-%m-%dT%H:%M:%S.000Z)"'"
    }
  }')
MESSAGE=$(echo $RESPONSE | grep -o '"message":"[^"]*"' | head -1 | sed 's/"message":"//;s/"//')
ID=$(echo $RESPONSE | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
echo -e "${GREEN}✅ Status: $MESSAGE${NC}"
echo -e "${GRAY}   ID: $ID${NC}"
echo ""

# Test 5: Idempotency Test
echo -e "${CYAN}Test 5: Idempotency Test (Duplicate Detection)${NC}"
echo -e "${GRAY}   Sending first request...${NC}"
RESPONSE1=$(curl -s -X POST "$BASE_URL/webhooks" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $API_KEY" \
  -H "X-Event-Id: test-event-unique-123" \
  -d '{
    "source": "test",
    "event": "idempotency.test",
    "payload": {"data": "test"}
  }')
ID1=$(echo $RESPONSE1 | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
echo -e "${GRAY}   First request ID: $ID1${NC}"

sleep 1

echo -e "${GRAY}   Sending duplicate request...${NC}"
RESPONSE2=$(curl -s -X POST "$BASE_URL/webhooks" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $API_KEY" \
  -H "X-Event-Id: test-event-unique-123" \
  -d '{
    "source": "test",
    "event": "idempotency.test",
    "payload": {"data": "test"}
  }')
ID2=$(echo $RESPONSE2 | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
DUPLICATE=$(echo $RESPONSE2 | grep -o '"duplicate":true')

if [ "$ID1" == "$ID2" ] && [ -n "$DUPLICATE" ]; then
    echo -e "${GREEN}   ✅ Duplicate detected correctly!${NC}"
    echo -e "${GRAY}   Same ID: $ID1 = $ID2${NC}"
else
    echo -e "${YELLOW}   ⚠️  Duplicate not detected${NC}"
fi
echo ""

# Test 6: Validation Error Test
echo -e "${CYAN}Test 6: Validation Error (Missing Field)${NC}"
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/webhooks" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $API_KEY" \
  -d '{
    "source": "github",
    "payload": {"test": "data"}
  }')

if [ "$HTTP_CODE" == "400" ]; then
    echo -e "${GREEN}✅ Correctly rejected (400 Bad Request)${NC}"
else
    echo -e "${RED}❌ Expected 400 but got: $HTTP_CODE${NC}"
fi
echo ""

# Test 7: List Webhooks
echo -e "${CYAN}Test 7: List All Webhooks${NC}"
RESPONSE=$(curl -s "$BASE_URL/webhooks?limit=10" \
  -H "X-API-Key: $API_KEY")
COUNT=$(echo $RESPONSE | grep -o '"count":[0-9]*' | grep -o '[0-9]*')
echo -e "${GREEN}✅ Found $COUNT webhooks${NC}"
echo ""

# Test 8: Filter by Source
echo -e "${CYAN}Test 8: Filter Webhooks by Source (GitHub)${NC}"
RESPONSE=$(curl -s "$BASE_URL/webhooks?source=github" \
  -H "X-API-Key: $API_KEY")
COUNT=$(echo $RESPONSE | grep -o '"count":[0-9]*' | grep -o '[0-9]*')
echo -e "${GREEN}✅ Found $COUNT GitHub webhooks${NC}"
echo ""

# Summary
echo -e "${CYAN}================================${NC}"
echo -e "${GREEN}✅ Testing Complete!${NC}"
echo ""
echo -e "${CYAN}📊 View all webhooks at: $BASE_URL/webhooks?api_key=$API_KEY${NC}"
echo -e "${CYAN}🏥 Health check at: $BASE_URL/health${NC}"
