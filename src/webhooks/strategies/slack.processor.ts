import { Injectable, Logger } from '@nestjs/common';
import { WebhookProcessorStrategy, ProcessedResult } from './webhook-processor.interface';
import { WebhookPayload, SlackPayload } from '../types';

/**
 * Slack Webhook Processor Strategy
 * Handles webhooks from Slack (messages, reactions, app events, etc.)
 */
@Injectable()
export class SlackProcessor implements WebhookProcessorStrategy {
    private readonly logger = new Logger(SlackProcessor.name);
    readonly source = 'slack';

    validate(event: string, payload: WebhookPayload): boolean {
        // Slack events have various types
        return true;
    }

    async process(event: string, payload: WebhookPayload): Promise<ProcessedResult> {
        const actions: string[] = [];
        const slackPayload = payload as SlackPayload;

        switch (event) {
            case 'message':
            case 'message.posted': {
                const channel = slackPayload.channel || 'unknown';
                const user = slackPayload.user || 'unknown';
                actions.push(`Message from ${user} in ${channel}`);
                actions.push('Log to analytics');
                break;
            }

            case 'reaction_added':
                actions.push(`Reaction added: ${slackPayload.reaction}`);
                break;

            case 'app_mention':
                actions.push('Bot mentioned, trigger response');
                break;

            case 'member_joined_channel':
                actions.push(`User joined channel: ${slackPayload.channel}`);
                break;

            default:
                actions.push(`Processed Slack event: ${event}`);
        }

        this.logger.log(`Slack webhook processed: ${actions.join(', ')}`);

        return {
            success: true,
            message: `Slack ${event} processed`,
            data: {
                channel: slackPayload.channel,
                user: slackPayload.user,
                team: slackPayload.team,
            },
            actions,
        };
    }
}
