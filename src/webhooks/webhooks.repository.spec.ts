import { Test, TestingModule } from '@nestjs/testing';
import { WebhooksRepository } from './webhooks.repository';
import { PrismaService } from '../common/prisma/prisma.service';

// Mock PrismaService
const mockPrismaService = {
    webhookEvent: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
    },
};

describe('WebhooksRepository', () => {
    let repository: WebhooksRepository;
    let prisma: typeof mockPrismaService;

    beforeEach(async () => {
        jest.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                WebhooksRepository,
                {
                    provide: PrismaService,
                    useValue: mockPrismaService,
                },
            ],
        }).compile();

        repository = module.get<WebhooksRepository>(WebhooksRepository);
        prisma = mockPrismaService;
    });

    describe('createEvent', () => {
        it('should create event with provided data', async () => {
            const eventData = {
                id: '01HN123ABC',
                source: 'github',
                event: 'push',
                payload: { ref: 'main' },
                uniqueKey: 'test-key',
            };
            const createdEvent = {
                ...eventData,
                payload: JSON.stringify(eventData.payload),
                receivedAt: new Date(),
            };
            prisma.webhookEvent.create.mockResolvedValue(createdEvent);

            const result = await repository.createEvent(eventData);

            expect(result).toBe(createdEvent);
            expect(prisma.webhookEvent.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    id: '01HN123ABC',
                    source: 'github',
                    event: 'push',
                    uniqueKey: 'test-key',
                }),
            });
        });

        it('should stringify payload as JSON', async () => {
            const eventData = {
                id: '01HN123ABC',
                source: 'github',
                event: 'push',
                payload: { nested: { data: true } },
                uniqueKey: 'test-key',
            };
            prisma.webhookEvent.create.mockResolvedValue({});

            await repository.createEvent(eventData);

            expect(prisma.webhookEvent.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    payload: JSON.stringify({ nested: { data: true } }),
                }),
            });
        });
    });

    describe('findById', () => {
        it('should return event when found', async () => {
            const event = { id: '01HN123ABC', source: 'github' };
            prisma.webhookEvent.findUnique.mockResolvedValue(event);

            const result = await repository.findById('01HN123ABC');

            expect(result).toBe(event);
            expect(prisma.webhookEvent.findUnique).toHaveBeenCalledWith({
                where: { id: '01HN123ABC' },
            });
        });

        it('should return null when not found', async () => {
            prisma.webhookEvent.findUnique.mockResolvedValue(null);

            const result = await repository.findById('nonexistent');

            expect(result).toBeNull();
        });
    });

    describe('findByUniqueKey', () => {
        it('should find by uniqueKey', async () => {
            const event = { id: '01HN123ABC', uniqueKey: 'test-key' };
            prisma.webhookEvent.findUnique.mockResolvedValue(event);

            const result = await repository.findByUniqueKey('test-key');

            expect(result).toBe(event);
            expect(prisma.webhookEvent.findUnique).toHaveBeenCalledWith({
                where: { uniqueKey: 'test-key' },
            });
        });
    });

    describe('listEvents', () => {
        it('should order by receivedAt DESC, id DESC', async () => {
            prisma.webhookEvent.findMany.mockResolvedValue([]);

            await repository.listEvents({ limit: 10 });

            expect(prisma.webhookEvent.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    orderBy: [{ receivedAt: 'desc' }, { id: 'desc' }],
                    take: 10,
                }),
            );
        });

        it('should apply source filter', async () => {
            prisma.webhookEvent.findMany.mockResolvedValue([]);

            await repository.listEvents({
                limit: 10,
                filters: { source: 'github' },
            });

            expect(prisma.webhookEvent.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({ source: 'github' }),
                }),
            );
        });

        it('should apply event filter', async () => {
            prisma.webhookEvent.findMany.mockResolvedValue([]);

            await repository.listEvents({
                limit: 10,
                filters: { event: 'push' },
            });

            expect(prisma.webhookEvent.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({ event: 'push' }),
                }),
            );
        });

        it('should apply cursor-based pagination', async () => {
            const cursorDate = new Date('2024-01-15T10:30:00.000Z');
            prisma.webhookEvent.findMany.mockResolvedValue([]);

            await repository.listEvents({
                limit: 10,
                cursor: { receivedAt: cursorDate, id: '01HN123ABC' },
            });

            expect(prisma.webhookEvent.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        OR: [
                            { receivedAt: { lt: cursorDate } },
                            {
                                AND: [{ receivedAt: cursorDate }, { id: { lt: '01HN123ABC' } }],
                            },
                        ],
                    }),
                }),
            );
        });
    });
});
