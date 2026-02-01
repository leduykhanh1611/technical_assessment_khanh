# Webhook Receiver Service 🚀

A high-performance, production-grade NestJS service for receiving, storing, and processing webhook events from multiple sources.

**Supported Webhook Sources:**
- 🐙 **GitHub** (push, pull_request, issues, star, fork, release, workflow_run, etc.)
- 💳 **Stripe** (payment_intent, subscription, invoice, customer events)
- 💬 **Slack** (message, reaction_added, app_mention, member_joined_channel)
- 🔧 **Custom/Unknown** sources (fallback processor for any webhook)

## 📑 Table of Contents
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Quick Start](#-quick-start)
- [API Documentation](#-api-documentation)
  - [Complete Test Scenarios](#-complete-test-scenarios)
  - [Valid Webhook Examples](#-valid-webhook-examples)
  - [Invalid Request Examples](#-invalid-request-examples-testing-validation)
  - [Idempotency Testing](#-idempotency-testing)
  - [List & Filter Webhooks](#2-list-webhooks)
  - [Get Webhook by ID](#3-get-webhook-by-id)
  - [Health Checks](#4-health-check-endpoints)
- [Quick Testing Guide](#-quick-testing-guide)
- [Testing](#-testing)
- [Analysis & Design](#-analysis--design)

## ✨ Key Features

- **🛡️ Multi-Layer Security**: 
  - API Key Authentication (Header/Query)
  - Helmet Security Headers
  - Rate Limiting (Global and configurable)
  - Payload Size Protection
  - CORS Configuration
- **🧩 Advanced Architecture**:
  - **Strategy Pattern** for source-specific processing (GitHub, Stripe, Slack)
  - **Factory Pattern** for dynamic processor selection
  - **Repository Pattern** for database abstraction
- **⚡ Performance & Reliability**:
  - Fast-path idempotency handling (SHA-256)
  - Cursor-based pagination (O(log N) performance)
  - Structured request/response logging with Correlation IDs
  - ULID for lexicographically sortable IDs
- **🏥 Operational Ready**:
  - Deep health check endpoints (`/health`, `/health/live`, `/health/ready`)
  - Full TypeScript type-safety (0 `any` references)
  - Extensive Test Coverage (Unit & E2E)

## 🛠️ Tech Stack

- **Framework**: [NestJS](https://nestjs.com/)
- **ORM**: [Prisma](https://www.prisma.io/)
- **Database**: SQLite (Postgres-compatible schema)
- **Validation**: Class-Validator & Class-Transformer
- **Security**: Helmet, Throttler
- **Monitoring**: Terminus

## 🚀 Quick Start

### 1. Installation
```bash
npm install
```

### 2. Environment Setup
The `.env` file is already configured. You can use it as-is or customize:

```bash
# .env file (already configured)
API_KEY=ac360cada3e9cdfcd034251bebef81657f013474ac9b3432d6527d8dacd258bb
PORT=3000
CORS_ORIGINS=http://localhost:3000,http://localhost:5173
MAX_BODY_SIZE=1mb
DATABASE_URL="file:./dev.db"
```

**To generate a new API key (optional):**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then update the `API_KEY` in `.env` and in the test scripts (`test-webhooks.ps1` and `test-webhooks.sh`).

### 3. Database Initialization
```bash
npx prisma migrate dev
```

### 4. Run Application
```bash
# Development
npm run start:dev

# Production
npm run build
npm run start:prod
```

## 📚 API Documentation

### 1. Ingest Webhook
`POST /webhooks`

**Headers:**
- `X-API-Key`: Your secure key (required)
- `X-Event-Id`: (Optional) Your custom idempotency key

**Request Body Schema:**
```json
{
  "source": "string (required, max 100 chars)",
  "event": "string (required, max 150 chars)",
  "payload": "object (required)"
}
```

---

### 📋 Complete Test Scenarios

#### ✅ Valid Webhook Examples

**1. GitHub - Push Event**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "github",
    "event": "push",
    "payload": {
      "ref": "refs/heads/main",
      "commits": [
        { "sha": "abc123", "message": "Fix bug" }
      ],
      "repository": {
        "name": "my-repo",
        "full_name": "user/my-repo"
      },
      "sender": {
        "login": "john"
      }
    }
  }'
```

**2. GitHub - Pull Request Event**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "github",
    "event": "pull_request",
    "payload": {
      "action": "opened",
      "number": 42,
      "pull_request": {
        "title": "Add new feature",
        "body": "This PR adds..."
      }
    }
  }'
```

**3. GitHub - Issue Event**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "github",
    "event": "issues",
    "payload": {
      "action": "opened",
      "issue": {
        "number": 123,
        "title": "Bug report"
      }
    }
  }'
```

**4. GitHub - Other Events** (star, fork, watch, release, workflow_run, etc.)
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "github",
    "event": "star",
    "payload": {
      "action": "created",
      "repository": { "full_name": "user/repo" }
    }
  }'
```

**5. Stripe - Payment Intent Succeeded**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "stripe",
    "event": "payment_intent.succeeded",
    "payload": {
      "id": "pi_123456",
      "amount": 5000,
      "currency": "usd",
      "customer": "cus_123"
    }
  }'
```

**6. Stripe - Subscription Created**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "stripe",
    "event": "subscription.created",
    "payload": {
      "id": "sub_123456",
      "customer": "cus_123",
      "status": "active"
    }
  }'
```

**7. Stripe - Invoice Payment**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "stripe",
    "event": "invoice.paid",
    "payload": {
      "id": "in_123456",
      "amount_paid": 2999,
      "customer_email": "user@example.com"
    }
  }'
```

**8. Slack - Message Posted**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "slack",
    "event": "message.posted",
    "payload": {
      "channel": "general",
      "user": "U123456",
      "text": "Hello team!",
      "team": "T123456"
    }
  }'
```

**9. Slack - Reaction Added**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "slack",
    "event": "reaction_added",
    "payload": {
      "reaction": "thumbsup",
      "user": "U123456",
      "channel": "C123456"
    }
  }'
```

**10. Slack - App Mention**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "slack",
    "event": "app_mention",
    "payload": {
      "text": "@bot help",
      "user": "U123456",
      "channel": "C123456"
    }
  }'
```

**11. Custom/Unknown Source** (Handled by default processor)
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "custom-service",
    "event": "user.registered",
    "payload": {
      "userId": "12345",
      "email": "user@example.com",
      "timestamp": "2026-02-01T10:00:00Z"
    }
  }'
```

**12. With Custom Idempotency Key**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Event-Id: evt_unique_12345" \
  -d '{
    "source": "webhook-provider",
    "event": "transaction.completed",
    "payload": { "amount": 100 }
  }'
```

---

#### ❌ Invalid Request Examples (Testing Validation)

**1. Missing API Key (401 Unauthorized)**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -d '{
    "source": "github",
    "event": "push",
    "payload": {}
  }'
```

**2. Invalid API Key (401 Unauthorized)**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: wrong-key" \
  -d '{
    "source": "github",
    "event": "push",
    "payload": {}
  }'
```

**3. Missing Required Field - source (400 Bad Request)**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "event": "push",
    "payload": {}
  }'
```

**4. Empty Source String (400 Bad Request)**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "",
    "event": "push",
    "payload": {}
  }'
```

**5. Missing Required Field - event (400 Bad Request)**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "github",
    "payload": {}
  }'
```

**6. Missing Required Field - payload (400 Bad Request)**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "github",
    "event": "push"
  }'
```

**7. Invalid Payload Type - Not an Object (400 Bad Request)**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "github",
    "event": "push",
    "payload": "this should be object"
  }'
```

**8. Unknown Field - Should be Rejected (400 Bad Request)**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "github",
    "event": "push",
    "payload": {},
    "unknownField": "should be rejected"
  }'
```

**9. Source Too Long - Max 100 chars (400 Bad Request)**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "verylongsourcenamethatexceedsonehundredcharacterslimitverylongsourcenamethatexceedsonehundredcharacterslimit",
    "event": "push",
    "payload": {}
  }'
```

**10. Event Too Long - Max 150 chars (400 Bad Request)**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "github",
    "event": "verylongeventnamethatexceedsonehundredfiftycharacterslimitverylongeventnamethatexceedsonehundredfiftycharacterslimitverylongeventnamethatexceedsonehundredfiftycharacterslimit",
    "payload": {}
  }'
```

---

#### 🔄 Idempotency Testing

**Send Same Payload Twice - Second Returns 200 with duplicate:true**
```bash
# First request - creates new webhook (201)
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "test",
    "event": "idempotency.test",
    "payload": { "uniqueData": "test123" }
  }'

# Second request - returns existing (200, duplicate: true)
curl -X POST http://localhost:3000/webhooks \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{
    "source": "test",
    "event": "idempotency.test",
    "payload": { "uniqueData": "test123" }
  }'
```

---

### 2. List Webhooks
`GET /webhooks`

**Query Parameters:**
- `limit`: Number of items per page (default: 50, max: 100)
- `cursor`: Pagination cursor for next page
- `source`: Filter by webhook source
- `event`: Filter by event type

**Examples:**

**1. Get All Webhooks (Default Pagination)**
```bash
curl http://localhost:3000/webhooks?api_key=your-api-key
```

**2. Filter by Source**
```bash
curl "http://localhost:3000/webhooks?source=github&api_key=your-api-key"
```

**3. Filter by Event**
```bash
curl "http://localhost:3000/webhooks?event=push&api_key=your-api-key"
```

**4. Filter by Source AND Event**
```bash
curl "http://localhost:3000/webhooks?source=stripe&event=payment_intent.succeeded&api_key=your-api-key"
```

**5. Custom Limit**
```bash
curl "http://localhost:3000/webhooks?limit=10&api_key=your-api-key"
```

**6. Pagination with Cursor**
```bash
# First page
curl "http://localhost:3000/webhooks?limit=20&api_key=your-api-key"

# Use nextCursor from response for next page
curl "http://localhost:3000/webhooks?limit=20&cursor=CURSOR_VALUE&api_key=your-api-key"
```

---

### 3. Get Webhook by ID
`GET /webhooks/:id`

**Example:**
```bash
curl http://localhost:3000/webhooks/01JKWXYZ123456789ABCDEFG \
  -H "X-API-Key: your-api-key"
```

**Response (200 OK):**
```json
{
  "id": "01JKWXYZ123456789ABCDEFG",
  "source": "github",
  "event": "push",
  "payload": { "ref": "refs/heads/main" },
  "receivedAt": "2026-02-01T10:30:00.000Z"
}
```

**Not Found (404):**
```bash
curl http://localhost:3000/webhooks/non-existent-id \
  -H "X-API-Key: your-api-key"
```

---

### 4. Health Check Endpoints
- `GET /health`: Comprehensive status (DB, memory, uptime)
- `GET /health/live`: Liveness probe (for K8s)
- `GET /health/ready`: Readiness probe (for K8s)

**Examples:**
```bash
# Full health check
curl http://localhost:3000/health

# Liveness (is service running?)
curl http://localhost:3000/health/live

# Readiness (is service ready to accept traffic?)
curl http://localhost:3000/health/ready
```

## 🧪 Testing

```bash
# Unit tests
npm test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

**📋 Complete Test Documentation:**
- [TEST-SCENARIOS.md](./TEST-SCENARIOS.md) - All test scenarios and checklist
- [TEST-RESULTS.md](./TEST-RESULTS.md) - ✅ Verified test results (all tests passed)

**Test Coverage:**
- ✅ All webhook sources (GitHub, Stripe, Slack, Custom)
- ✅ All validation test cases
- ✅ Idempotency testing (SHA-256 hash & X-Event-Id header)
- ✅ Filter and pagination scenarios
- ✅ Authentication tests
- ✅ Error handling (400, 401, 404)

---

## 🔧 Quick Testing Guide

### Automated Test Scripts
We provide ready-to-use test scripts:

**For Windows (PowerShell):**
```powershell
# The script already has the correct API_KEY configured
.\test-webhooks.ps1
```

**For Linux/Mac (Bash):**
```bash
# Make executable
chmod +x test-webhooks.sh
./test-webhooks.sh
```

**Note:** The test scripts are pre-configured with the API key from your `.env` file. If you change your API key, update it in the scripts.

These scripts will automatically test:
- ✅ All webhook sources (GitHub, Stripe, Slack, Custom)
- ✅ Idempotency detection
- ✅ Validation errors
- ✅ Filtering and pagination

---

### Setup for Testing
1. Make sure the service is running: `npm run start:dev`
2. Set your API key in `.env` file
3. Open a new terminal for testing

### Using cURL (Linux/Mac/Git Bash)
All examples above use cURL format. 

### Using PowerShell (Windows)
PowerShell uses different syntax. Here are Windows-friendly examples:

**GitHub Push Event:**
```powershell
$headers = @{
    "Content-Type" = "application/json"
    "X-API-Key" = "your-api-key"
}
$body = @{
    source = "github"
    event = "push"
    payload = @{
        ref = "refs/heads/main"
        commits = @(@{ sha = "abc123"; message = "Fix bug" })
    }
} | ConvertTo-Json -Depth 10

Invoke-RestMethod -Uri "http://localhost:3000/webhooks" -Method Post -Headers $headers -Body $body
```

**Stripe Payment Event:**
```powershell
$headers = @{
    "Content-Type" = "application/json"
    "X-API-Key" = "your-api-key"
}
$body = @{
    source = "stripe"
    event = "payment_intent.succeeded"
    payload = @{
        id = "pi_123456"
        amount = 5000
        currency = "usd"
    }
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/webhooks" -Method Post -Headers $headers -Body $body
```

**List Webhooks:**
```powershell
$headers = @{ "X-API-Key" = "your-api-key" }
Invoke-RestMethod -Uri "http://localhost:3000/webhooks" -Headers $headers
```

**Filter by Source:**
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/webhooks?source=github" -Headers $headers
```

### Using cURL (Command Line)
All examples above use cURL. Make sure to:
1. Replace `your-api-key` with your actual API key from `.env`
2. Service must be running (`npm run start:dev`)
3. For Windows CMD, use `"` instead of `'` for JSON

### Using Postman or Insomnia
1. Import the `postman-collection.json` file from the project root
2. Set the `apiKey` variable in collection variables
3. Start testing all endpoints with pre-configured examples

**Quick Import:**
- **Postman**: File → Import → Select `postman-collection.json`
- **Insomnia**: Import/Export → Import Data → From File

The collection includes:
- ✅ All webhook source examples (GitHub, Stripe, Slack, Custom)
- ✅ List, filter, and pagination examples
- ✅ Validation error tests
- ✅ Authentication tests
- ✅ Health check endpoints

### Using JavaScript/Fetch
```javascript
const response = await fetch('http://localhost:3000/webhooks', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-API-Key': 'your-api-key'
  },
  body: JSON.stringify({
    source: 'github',
    event: 'push',
    payload: { ref: 'refs/heads/main' }
  })
});
const data = await response.json();
console.log(data);
```

### Testing Checklist
- ✅ Authentication (valid/invalid API key)
- ✅ All webhook sources (GitHub, Stripe, Slack, Custom)
- ✅ All event types per source
- ✅ Validation errors (missing fields, wrong types)
- ✅ Idempotency (duplicate detection)
- ✅ Pagination (limit, cursor)
- ✅ Filtering (by source, event)
- ✅ Health checks

---

## 📝 Analysis & Design
For a deep dive into the technical decisions, security fixes, and architectural patterns applied during this assessment, please refer to [ANALYSIS.md](./ANALYSIS.md).
