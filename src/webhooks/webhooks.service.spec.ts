import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { WebhooksService } from './webhooks.service';
import { WebhooksRepository } from './webhooks.repository';
import { ProcessorFactory } from './strategies';
import { Prisma } from '@prisma/client';

// Mock repository
const mockRepository = {
    createEvent: jest.fn(),
    findById: jest.fn(),
    findByUniqueKey: jest.fn(),
    listEvents: jest.fn(),
};

// Mock processor factory
const mockProcessorFactory = {
    process: jest.fn().mockResolvedValue({
        success: true,
        message: 'Test processed',
        actions: ['test action'],
    }),
    getProcessor: jest.fn(),
    getSupportedSources: jest.fn().mockReturnValue(['github', 'stripe', 'slack']),
};

describe('WebhooksService', () => {
    let service: WebhooksService;
    let repository: typeof mockRepository;

    beforeEach(async () => {
        jest.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                WebhooksService,
                {
                    provide: WebhooksRepository,
                    useValue: mockRepository,
                },
                {
                    provide: ProcessorFactory,
                    useValue: mockProcessorFactory,
                },
            ],
        }).compile();

        service = module.get<WebhooksService>(WebhooksService);
        repository = mockRepository;
    });

    describe('createWebhook', () => {
        const input = {
            source: 'github',
            event: 'push',
            payload: { ref: 'refs/heads/main' },
        };

        it('should create new webhook and return 201', async () => {
            const createdEvent = {
                id: '01HN123ABC',
                source: 'github',
                event: 'push',
                payload: JSON.stringify({ ref: 'refs/heads/main' }),
                receivedAt: new Date(),
                uniqueKey: 'test-key',
            };
            repository.createEvent.mockResolvedValue(createdEvent);

            const result = await service.createWebhook(input);

            expect(result.httpStatus).toBe(201);
            expect(result.body.id).toBe('01HN123ABC');
            expect(result.body.message).toContain('created');
            expect(result.body.duplicate).toBeUndefined();
            expect(repository.createEvent).toHaveBeenCalledTimes(1);
        });

        it('should return 200 for duplicate event', async () => {
            const existingEvent = {
                id: '01HN123ABC',
                uniqueKey: 'existing-key',
            };

            // Simulate unique constraint violation
            const prismaError = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
                code: 'P2002',
                clientVersion: '6.19.2',
            });
            repository.createEvent.mockRejectedValue(prismaError);
            repository.findByUniqueKey.mockResolvedValue(existingEvent);

            const result = await service.createWebhook(input);

            expect(result.httpStatus).toBe(200);
            expect(result.body.duplicate).toBe(true);
            expect(result.body.id).toBe('01HN123ABC');
            expect(result.body.message).toContain('Duplicate');
        });

        it('should use X-Event-Id header for uniqueKey when provided', async () => {
            const createdEvent = {
                id: '01HN123ABC',
                source: 'github',
                event: 'push',
                payload: JSON.stringify({ ref: 'refs/heads/main' }),
                receivedAt: new Date(),
                uniqueKey: 'github:evt-123',
            };
            repository.createEvent.mockResolvedValue(createdEvent);

            await service.createWebhook(input, 'evt-123');

            expect(repository.createEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    uniqueKey: 'github:evt-123',
                }),
            );
        });

        it('should compute hash-based uniqueKey when no X-Event-Id', async () => {
            const createdEvent = {
                id: '01HN123ABC',
                source: 'github',
                event: 'push',
                payload: JSON.stringify({ ref: 'refs/heads/main' }),
                receivedAt: new Date(),
                uniqueKey: 'some-hash',
            };
            repository.createEvent.mockResolvedValue(createdEvent);

            await service.createWebhook(input);

            expect(repository.createEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    uniqueKey: expect.stringMatching(/^[a-f0-9]{64}$/),
                }),
            );
        });

        it('should re-throw non-duplicate errors', async () => {
            const otherError = new Error('Database connection failed');
            repository.createEvent.mockRejectedValue(otherError);

            await expect(service.createWebhook(input)).rejects.toThrow('Database connection failed');
        });
    });

    describe('getWebhookById', () => {
        it('should return webhook when found', async () => {
            const event = {
                id: '01HN123ABC',
                source: 'github',
                event: 'push',
                payload: JSON.stringify({ ref: 'main' }),
                receivedAt: new Date('2024-01-15T10:30:00.000Z'),
            };
            repository.findById.mockResolvedValue(event);

            const result = await service.getWebhookById('01HN123ABC');

            expect(result.id).toBe('01HN123ABC');
            expect(result.source).toBe('github');
            expect(result.payload).toEqual({ ref: 'main' });
        });

        it('should throw NotFoundException when not found', async () => {
            repository.findById.mockResolvedValue(null);

            await expect(service.getWebhookById('nonexistent')).rejects.toThrow(NotFoundException);
        });
    });

    describe('listWebhooks', () => {
        it('should return webhooks with count', async () => {
            const events = [
                {
                    id: '01HN123ABC',
                    source: 'github',
                    event: 'push',
                    payload: JSON.stringify({ ref: 'main' }),
                    receivedAt: new Date(),
                },
            ];
            repository.listEvents.mockResolvedValue(events);

            const result = await service.listWebhooks({ limit: 10 });

            expect(result.webhooks).toHaveLength(1);
            expect(result.count).toBe(1);
            expect(result.webhooks[0].payload).toEqual({ ref: 'main' });
        });

        it('should return nextCursor when more results exist', async () => {
            const baseDate = new Date('2024-01-15T10:30:00.000Z');
            const events = Array.from({ length: 11 }, (_, i) => ({
                id: `01HN${i.toString().padStart(6, '0')}`,
                source: 'github',
                event: 'push',
                payload: JSON.stringify({}),
                receivedAt: new Date(baseDate.getTime() - i * 86400000), // subtract i days
            }));
            repository.listEvents.mockResolvedValue(events);

            const result = await service.listWebhooks({ limit: 10 });

            expect(result.webhooks).toHaveLength(10);
            expect(result.count).toBe(10);
            expect(result.nextCursor).toBeDefined();
        });

        it('should not return nextCursor when no more results', async () => {
            const events = [
                {
                    id: '01HN123ABC',
                    source: 'github',
                    event: 'push',
                    payload: JSON.stringify({}),
                    receivedAt: new Date(),
                },
            ];
            repository.listEvents.mockResolvedValue(events);

            const result = await service.listWebhooks({ limit: 10 });

            expect(result.nextCursor).toBeUndefined();
        });

        it('should pass filters to repository', async () => {
            repository.listEvents.mockResolvedValue([]);

            await service.listWebhooks({
                limit: 10,
                source: 'github',
                event: 'push',
            });

            expect(repository.listEvents).toHaveBeenCalledWith(
                expect.objectContaining({
                    filters: { source: 'github', event: 'push' },
                }),
            );
        });

        it('should decode and pass cursor to repository', async () => {
            const date = new Date('2024-01-15T10:30:00.000Z');
            const cursor = Buffer.from(`${date.toISOString()}|01HN123ABC`).toString('base64');
            repository.listEvents.mockResolvedValue([]);

            await service.listWebhooks({ limit: 10, cursor });

            expect(repository.listEvents).toHaveBeenCalledWith(
                expect.objectContaining({
                    cursor: {
                        receivedAt: expect.any(Date),
                        id: '01HN123ABC',
                    },
                }),
            );
        });
    });
});
