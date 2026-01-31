/**
 * Common type definitions for webhook payloads
 * Replaces all `any` types with proper definitions
 */

// Base webhook payload - all webhooks extend this
export interface WebhookPayload {
    [key: string]: unknown;
}

// GitHub specific payloads
export interface GitHubPushPayload extends WebhookPayload {
    ref?: string;
    repository?: {
        name?: string;
        full_name?: string;
    };
    commits?: Array<{
        message?: string;
        sha?: string;
    }>;
    sender?: {
        login?: string;
    };
}

export interface GitHubPullRequestPayload extends WebhookPayload {
    action?: string;
    number?: number;
    title?: string;
    pull_request?: {
        title?: string;
        body?: string;
    };
}

export interface GitHubIssuePayload extends WebhookPayload {
    action?: string;
    issue?: {
        number?: number;
        title?: string;
    };
}

// Stripe specific payloads
export interface StripePayload extends WebhookPayload {
    id?: string;
    object?: string;
    amount?: number;
    amount_paid?: number;
    currency?: string;
    customer?: string;
    customer_email?: string;
}

// Slack specific payloads
export interface SlackPayload extends WebhookPayload {
    channel?: string;
    user?: string;
    team?: string;
    text?: string;
    reaction?: string;
}

// Processed result from strategy
export interface ProcessedResult {
    success: boolean;
    message: string;
    data?: WebhookPayload;
    actions?: string[];
}
