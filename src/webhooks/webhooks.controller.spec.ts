import { Test, TestingModule } from '@nestjs/testing';
import { WebhooksController } from './webhooks.controller';
import { WebhooksService } from './webhooks.service';

const mockService = {
    createWebhook: jest.fn(),
    getWebhookById: jest.fn(),
    listWebhooks: jest.fn(),
};

describe('WebhooksController', () => {
    let controller: WebhooksController;
    let service: typeof mockService;

    beforeEach(async () => {
        jest.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            controllers: [WebhooksController],
            providers: [
                {
                    provide: WebhooksService,
                    useValue: mockService,
                },
            ],
        }).compile();

        controller = module.get<WebhooksController>(WebhooksController);
        service = mockService;
    });

    describe('POST /webhooks', () => {
        it('should call service with dto and xEventId', async () => {
            const dto = { source: 'github', event: 'push', payload: { ref: 'main' } };
            const mockRes = {
                status: jest.fn().mockReturnThis(),
                json: jest.fn().mockReturnThis(),
            };
            service.createWebhook.mockResolvedValue({
                httpStatus: 201,
                body: { id: '01HN123ABC', message: 'Created' },
            });

            await controller.createWebhook(dto, 'evt-123', mockRes as any);

            expect(service.createWebhook).toHaveBeenCalledWith(dto, 'evt-123');
            expect(mockRes.status).toHaveBeenCalledWith(201);
            expect(mockRes.json).toHaveBeenCalledWith({ id: '01HN123ABC', message: 'Created' });
        });

        it('should return 200 for duplicate', async () => {
            const dto = { source: 'github', event: 'push', payload: {} };
            const mockRes = {
                status: jest.fn().mockReturnThis(),
                json: jest.fn().mockReturnThis(),
            };
            service.createWebhook.mockResolvedValue({
                httpStatus: 200,
                body: { id: '01HN123ABC', message: 'Duplicate', duplicate: true },
            });

            await controller.createWebhook(dto, undefined, mockRes as any);

            expect(mockRes.status).toHaveBeenCalledWith(200);
        });
    });

    describe('GET /webhooks', () => {
        it('should call service with query params', async () => {
            const query = { limit: 20, source: 'github' };
            service.listWebhooks.mockResolvedValue({
                webhooks: [],
                count: 0,
            });

            const result = await controller.listWebhooks(query as any);

            expect(service.listWebhooks).toHaveBeenCalledWith(query);
            expect(result).toEqual({ webhooks: [], count: 0 });
        });
    });

    describe('GET /webhooks/:id', () => {
        it('should return webhook from service', async () => {
            const webhook = { id: '01HN123ABC', source: 'github', event: 'push' };
            service.getWebhookById.mockResolvedValue(webhook);

            const result = await controller.getWebhookById('01HN123ABC');

            expect(service.getWebhookById).toHaveBeenCalledWith('01HN123ABC');
            expect(result).toBe(webhook);
        });
    });
});
