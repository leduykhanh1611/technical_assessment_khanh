import { WebhookPayload, ProcessedResult } from '../types';

/**
 * Strategy Pattern Interface
 * Defines the contract for processing webhooks from different sources
 */
export interface WebhookProcessorStrategy {
    /**
     * The source this processor handles (e.g., 'github', 'stripe')
     */
    readonly source: string;

    /**
     * Process the webhook payload
     * @param event - The event type
     * @param payload - The webhook payload
     * @returns Processed result with any additional data
     */
    process(event: string, payload: WebhookPayload): Promise<ProcessedResult>;

    /**
     * Validate the webhook payload for this source
     * @param event - The event type
     * @param payload - The webhook payload
     * @returns true if valid, throws error if invalid
     */
    validate(event: string, payload: WebhookPayload): boolean;
}

// Re-export ProcessedResult for convenience
export type { ProcessedResult } from '../types';
