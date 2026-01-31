import { Injectable, Logger } from '@nestjs/common';
import { WebhookProcessorStrategy, ProcessedResult } from './webhook-processor.interface';
import { WebhookPayload, StripePayload } from '../types';

/**
 * Stripe Webhook Processor Strategy
 * Handles webhooks from Stripe (payment, subscription, invoice, etc.)
 */
@Injectable()
export class StripeProcessor implements WebhookProcessorStrategy {
    private readonly logger = new Logger(StripeProcessor.name);
    readonly source = 'stripe';

    validate(event: string, payload: WebhookPayload): boolean {
        // Stripe events follow pattern: resource.action
        if (!event.includes('.')) {
            this.logger.warn(`Unusual Stripe event format: ${event}`);
        }
        return true;
    }

    async process(event: string, payload: WebhookPayload): Promise<ProcessedResult> {
        const actions: string[] = [];
        const [resource, action] = event.split('.');
        const stripePayload = payload as StripePayload;

        switch (resource) {
            case 'payment_intent': {
                const amount = stripePayload.amount ? stripePayload.amount / 100 : 0;
                const currency = stripePayload.currency?.toUpperCase() || 'USD';
                actions.push(`Payment ${action}: ${amount} ${currency}`);

                if (action === 'succeeded') {
                    actions.push('Trigger order fulfillment');
                    actions.push('Send receipt email');
                }
                break;
            }

            case 'subscription': {
                const subId = stripePayload.id || 'unknown';
                actions.push(`Subscription ${subId} ${action}`);

                if (action === 'created') {
                    actions.push('Provision user access');
                } else if (action === 'deleted') {
                    actions.push('Revoke user access');
                }
                break;
            }

            case 'invoice': {
                const invoiceId = stripePayload.id || 'unknown';
                const invoiceAmount = stripePayload.amount_paid ? stripePayload.amount_paid / 100 : 0;
                actions.push(`Invoice ${invoiceId}: ${invoiceAmount}`);
                break;
            }

            case 'customer':
                actions.push(`Customer ${action}`);
                break;

            default:
                actions.push(`Processed Stripe ${resource}.${action}`);
        }

        this.logger.log(`Stripe webhook processed: ${actions.join(', ')}`);

        return {
            success: true,
            message: `Stripe ${event} processed`,
            data: {
                stripeId: stripePayload.id,
                customer: stripePayload.customer,
                amount: stripePayload.amount,
            },
            actions,
        };
    }
}
