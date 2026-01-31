import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const supertest = require('supertest');
import { AppModule } from 'src/app.module';
import { PrismaService } from 'src/common/prisma/prisma.service';

// Set API_KEY for tests
process.env.API_KEY = 'test-api-key-for-e2e';
const API_KEY = process.env.API_KEY;

describe('Webhooks (e2e)', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let httpServer: any;

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();

        // Apply same settings as main.ts
        app.useGlobalPipes(
            new ValidationPipe({
                whitelist: true,
                forbidNonWhitelisted: true,
                transform: true,
            }),
        );

        prisma = app.get(PrismaService);
        await app.init();

        httpServer = app.getHttpServer();
    });

    beforeEach(async () => {
        // Clean up database before each test
        await prisma.webhookEvent.deleteMany();
    });

    afterAll(async () => {
        // Clean up and close
        await prisma.webhookEvent.deleteMany();
        await app.close();
    });

    describe('Authentication', () => {
        it('should reject request without API key (401)', async () => {
            await supertest(httpServer)
                .get('/webhooks')
                .expect(401);
        });

        it('should reject request with invalid API key (401)', async () => {
            await supertest(httpServer)
                .get('/webhooks')
                .set('X-API-Key', 'wrong-key')
                .expect(401);
        });

        it('should accept request with valid API key', async () => {
            await supertest(httpServer)
                .get('/webhooks')
                .set('X-API-Key', API_KEY)
                .expect(200);
        });

        it('should accept API key via query parameter', async () => {
            await supertest(httpServer)
                .get(`/webhooks?api_key=${API_KEY}`)
                .expect(200);
        });
    });

    describe('POST /webhooks', () => {
        it('should create a new webhook event (201)', async () => {
            const payload = {
                source: 'github',
                event: 'push',
                payload: { ref: 'refs/heads/main', commits: [] },
            };

            const response = await supertest(httpServer)
                .post('/webhooks')
                .set('X-API-Key', API_KEY)
                .send(payload)
                .expect(201);

            expect(response.body.id).toBeDefined();
            expect(response.body.message).toContain('created');

            // Verify it's actually in the database
            const dbRecord = await prisma.webhookEvent.findUnique({
                where: { id: response.body.id },
            });
            expect(dbRecord).toBeDefined();
            expect(dbRecord?.source).toBe('github');
            expect(dbRecord?.event).toBe('push');
        });

        it('should return 200 for duplicate event (idempotent)', async () => {
            const payload = {
                source: 'stripe',
                event: 'payment.succeeded',
                payload: { amount: 1000 },
            };

            // First request - should create
            const first = await supertest(httpServer)
                .post('/webhooks')
                .set('X-API-Key', API_KEY)
                .send(payload)
                .expect(201);

            // Second request - same payload, should be duplicate
            const second = await supertest(httpServer)
                .post('/webhooks')
                .set('X-API-Key', API_KEY)
                .send(payload)
                .expect(200);

            expect(second.body.duplicate).toBe(true);
            expect(second.body.id).toBe(first.body.id);

            // Verify only one record in database
            const count = await prisma.webhookEvent.count();
            expect(count).toBe(1);
        });

        it('should use X-Event-Id header for idempotency', async () => {
            const eventId = 'evt_unique_123';
            const payload = {
                source: 'webhook-provider',
                event: 'test.event',
                payload: { data: 'test' },
            };

            // First request with X-Event-Id
            const first = await supertest(httpServer)
                .post('/webhooks')
                .set('X-API-Key', API_KEY)
                .set('X-Event-Id', eventId)
                .send(payload)
                .expect(201);

            // Second request with same X-Event-Id but different payload
            const differentPayload = {
                source: 'webhook-provider',
                event: 'test.event',
                payload: { data: 'different' },
            };

            const second = await supertest(httpServer)
                .post('/webhooks')
                .set('X-API-Key', API_KEY)
                .set('X-Event-Id', eventId)
                .send(differentPayload)
                .expect(200);

            expect(second.body.duplicate).toBe(true);
            expect(second.body.id).toBe(first.body.id);
        });

        it('should reject invalid payload (400)', async () => {
            const invalidPayload = {
                source: '', // empty source
                event: 'push',
                payload: {},
            };

            await supertest(httpServer)
                .post('/webhooks')
                .set('X-API-Key', API_KEY)
                .send(invalidPayload)
                .expect(400);
        });

        it('should reject unknown fields (400)', async () => {
            const payloadWithExtraField = {
                source: 'github',
                event: 'push',
                payload: {},
                unknownField: 'should be rejected',
            };

            await supertest(httpServer)
                .post('/webhooks')
                .set('X-API-Key', API_KEY)
                .send(payloadWithExtraField)
                .expect(400);
        });
    });

    describe('GET /webhooks', () => {
        beforeEach(async () => {
            // Create test data
            const events = [
                { source: 'github', event: 'push', payload: { ref: 'main' } },
                { source: 'github', event: 'pull_request', payload: { action: 'opened' } },
                { source: 'stripe', event: 'payment.succeeded', payload: { amount: 1000 } },
                { source: 'slack', event: 'message.posted', payload: { text: 'hello' } },
            ];

            for (const e of events) {
                await supertest(httpServer)
                    .post('/webhooks')
                    .set('X-API-Key', API_KEY)
                    .send(e);
                // Small delay to ensure different timestamps
                await new Promise(resolve => setTimeout(resolve, 10));
            }
        });

        it('should return all webhooks', async () => {
            const response = await supertest(httpServer)
                .get('/webhooks')
                .set('X-API-Key', API_KEY)
                .expect(200);

            expect(response.body.webhooks).toHaveLength(4);
            expect(response.body.count).toBe(4);
        });

        it('should filter by source', async () => {
            const response = await supertest(httpServer)
                .get('/webhooks?source=github')
                .set('X-API-Key', API_KEY)
                .expect(200);

            expect(response.body.webhooks).toHaveLength(2);
            expect(response.body.webhooks.every((w: any) => w.source === 'github')).toBe(true);
        });

        it('should filter by event', async () => {
            const response = await supertest(httpServer)
                .get('/webhooks?event=push')
                .set('X-API-Key', API_KEY)
                .expect(200);

            expect(response.body.webhooks).toHaveLength(1);
            expect(response.body.webhooks[0].event).toBe('push');
        });

        it('should paginate with limit', async () => {
            const response = await supertest(httpServer)
                .get('/webhooks?limit=2')
                .set('X-API-Key', API_KEY)
                .expect(200);

            expect(response.body.webhooks).toHaveLength(2);
            expect(response.body.count).toBe(2);
            expect(response.body.nextCursor).toBeDefined();
        });

        it('should paginate with cursor', async () => {
            // Get first page
            const firstPage = await supertest(httpServer)
                .get('/webhooks?limit=2')
                .set('X-API-Key', API_KEY)
                .expect(200);

            expect(firstPage.body.nextCursor).toBeDefined();

            // Get second page
            const secondPage = await supertest(httpServer)
                .get(`/webhooks?limit=2&cursor=${firstPage.body.nextCursor}`)
                .set('X-API-Key', API_KEY)
                .expect(200);

            expect(secondPage.body.webhooks).toHaveLength(2);

            // Ensure no overlap between pages
            const firstIds = firstPage.body.webhooks.map((w: any) => w.id);
            const secondIds = secondPage.body.webhooks.map((w: any) => w.id);
            const overlap = firstIds.filter((id: string) => secondIds.includes(id));
            expect(overlap).toHaveLength(0);
        });

        it('should order by receivedAt DESC (newest first)', async () => {
            const response = await supertest(httpServer)
                .get('/webhooks')
                .set('X-API-Key', API_KEY)
                .expect(200);

            const dates = response.body.webhooks.map((w: any) => new Date(w.receivedAt).getTime());
            for (let i = 0; i < dates.length - 1; i++) {
                expect(dates[i]).toBeGreaterThanOrEqual(dates[i + 1]);
            }
        });
    });

    describe('GET /webhooks/:id', () => {
        it('should return webhook by id', async () => {
            // Create a webhook first
            const createResponse = await supertest(httpServer)
                .post('/webhooks')
                .set('X-API-Key', API_KEY)
                .send({
                    source: 'test',
                    event: 'created',
                    payload: { key: 'value' },
                })
                .expect(201);

            const id = createResponse.body.id;

            // Get by id
            const response = await supertest(httpServer)
                .get(`/webhooks/${id}`)
                .set('X-API-Key', API_KEY)
                .expect(200);

            expect(response.body.id).toBe(id);
            expect(response.body.source).toBe('test');
            expect(response.body.event).toBe('created');
            expect(response.body.payload).toEqual({ key: 'value' });
            expect(response.body.receivedAt).toBeDefined();
        });

        it('should return 404 for non-existent id', async () => {
            await supertest(httpServer)
                .get('/webhooks/non-existent-id')
                .set('X-API-Key', API_KEY)
                .expect(404);
        });
    });
});
