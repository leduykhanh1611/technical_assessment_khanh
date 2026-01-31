# Webhook Receiver Service 🚀

A high-performance, production-grade NestJS service for receiving, storing, and processing webhook events from multiple sources.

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
```bash
cp .env.example .env
# Edit .env with your secrets
```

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
- `X-API-Key`: Your secure key
- `X-Event-Id`: (Optional) Your custom idempotency key

**Example Body (GitHub):**
```json
{
  "source": "github",
  "event": "push",
  "payload": { "ref": "main", "commits": [] }
}
```

### 2. List Webhooks
`GET /webhooks`

**Query Params:**
- `limit`: Number of items (default 50)
- `cursor`: Pagination cursor
- `source`: Filter by source
- `event`: Filter by event type

### 3. Monitoring
- `GET /health`: Comprehensive status
- `GET /health/live`: Liveness probe
- `GET /health/ready`: Readiness probe

## 🧪 Testing

```bash
# Unit tests
npm test

# E2E tests
npm run test:e2e
```

## 📝 Analysis & Design
For a deep dive into the technical decisions, security fixes, and architectural patterns applied during this assessment, please refer to [ANALYSIS.md](./ANALYSIS.md).
