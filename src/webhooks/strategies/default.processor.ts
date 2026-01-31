import { Injectable, Logger } from '@nestjs/common';
import { WebhookProcessorStrategy, ProcessedResult } from './webhook-processor.interface';
import { WebhookPayload } from '../types';

/**
 * Default Webhook Processor Strategy
 * Fallback processor for unknown webhook sources
 */
@Injectable()
export class DefaultProcessor implements WebhookProcessorStrategy {
    private readonly logger = new Logger(DefaultProcessor.name);
    readonly source = 'default';

    validate(event: string, payload: WebhookPayload): boolean {
        // Accept all payloads for unknown sources
        return true;
    }

    async process(event: string, payload: WebhookPayload): Promise<ProcessedResult> {
        this.logger.log(`Processing unknown source webhook: ${event}`);

        return {
            success: true,
            message: `Generic webhook processed: ${event}`,
            data: {
                payloadKeys: Object.keys(payload),
                payloadSize: JSON.stringify(payload).length,
            },
            actions: ['Logged to database', 'No specific processing applied'],
        };
    }
}
