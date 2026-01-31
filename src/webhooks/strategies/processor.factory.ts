import { Injectable, Logger } from '@nestjs/common';
import { WebhookProcessorStrategy, ProcessedResult } from './webhook-processor.interface';
import { GitHubProcessor } from './github.processor';
import { StripeProcessor } from './stripe.processor';
import { SlackProcessor } from './slack.processor';
import { DefaultProcessor } from './default.processor';
import { WebhookPayload } from '../types';

/**
 * Factory Pattern for creating/selecting the appropriate processor strategy
 * Based on the webhook source, returns the correct processor
 */
@Injectable()
export class ProcessorFactory {
    private readonly logger = new Logger(ProcessorFactory.name);
    private readonly processors: Map<string, WebhookProcessorStrategy>;

    constructor(
        private readonly githubProcessor: GitHubProcessor,
        private readonly stripeProcessor: StripeProcessor,
        private readonly slackProcessor: SlackProcessor,
        private readonly defaultProcessor: DefaultProcessor,
    ) {
        // Register all processors with explicit type
        this.processors = new Map<string, WebhookProcessorStrategy>();
        this.processors.set('github', this.githubProcessor);
        this.processors.set('stripe', this.stripeProcessor);
        this.processors.set('slack', this.slackProcessor);

        this.logger.log(`Registered ${this.processors.size} webhook processors`);
    }

    /**
     * Get the appropriate processor for a webhook source
     * Falls back to DefaultProcessor for unknown sources
     */
    getProcessor(source: string): WebhookProcessorStrategy {
        const normalizedSource = source.toLowerCase();
        const processor = this.processors.get(normalizedSource);

        if (processor) {
            this.logger.debug(`Using ${normalizedSource} processor`);
            return processor;
        }

        this.logger.debug(`No specific processor for '${source}', using default`);
        return this.defaultProcessor;
    }

    /**
     * Process a webhook using the appropriate strategy
     */
    async process(
        source: string,
        event: string,
        payload: WebhookPayload,
    ): Promise<ProcessedResult> {
        const processor = this.getProcessor(source);

        // Validate first
        processor.validate(event, payload);

        // Then process
        return processor.process(event, payload);
    }

    /**
     * Get list of supported sources
     */
    getSupportedSources(): string[] {
        return Array.from(this.processors.keys());
    }
}
