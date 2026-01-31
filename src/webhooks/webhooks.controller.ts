import {
    Controller,
    Post,
    Get,
    Param,
    Body,
    Query,
    Headers,
    Res,
    UseGuards,
} from '@nestjs/common';
import { WebhooksService } from './webhooks.service';
import { CreateWebhookDto } from './dto/create-webhook.dto';
import { ListWebhooksDto } from './dto/list-webhooks.dto';
import { ApiKeyGuard, PayloadSizeGuard } from '../common/guards';

@Controller('webhooks')
@UseGuards(PayloadSizeGuard, ApiKeyGuard) // Check size first, then auth
export class WebhooksController {
    constructor(private readonly webhooksService: WebhooksService) { }

    /**
     * POST /webhooks
     * Receives and stores a webhook event with idempotent handling.
     */
    @Post()
    async createWebhook(
        @Body() createWebhookDto: CreateWebhookDto,
        @Headers('x-event-id') xEventId: string | undefined,
        @Res() res: import('express').Response,
    ) {
        const result = await this.webhooksService.createWebhook(
            createWebhookDto,
            xEventId,
        );

        return res.status(result.httpStatus).json(result.body);
    }

    /**
     * GET /webhooks
     * Returns a list of stored webhooks with pagination and optional filters.
     */
    @Get()
    async listWebhooks(@Query() listWebhooksDto: ListWebhooksDto) {
        return this.webhooksService.listWebhooks(listWebhooksDto);
    }

    /**
     * GET /webhooks/:id
     * Returns a single webhook by ID.
     */
    @Get(':id')
    async getWebhookById(@Param('id') id: string) {
        return this.webhooksService.getWebhookById(id);
    }
}
