import { Module } from '@nestjs/common';
import { WebhooksController } from './webhooks.controller';
import { WebhooksService } from './webhooks.service';
import { WebhooksRepository } from './webhooks.repository';
import {
    ProcessorFactory,
    GitHubProcessor,
    StripeProcessor,
    SlackProcessor,
    DefaultProcessor,
} from './strategies';

@Module({
    controllers: [WebhooksController],
    providers: [
        WebhooksService,
        WebhooksRepository,
        // Strategy Pattern - Processors
        ProcessorFactory,
        GitHubProcessor,
        StripeProcessor,
        SlackProcessor,
        DefaultProcessor,
    ],
    exports: [WebhooksService, ProcessorFactory],
})
export class WebhooksModule { }
