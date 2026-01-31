import { Injectable, Logger } from '@nestjs/common';
import { WebhookProcessorStrategy, ProcessedResult } from './webhook-processor.interface';
import { WebhookPayload, GitHubPushPayload, GitHubPullRequestPayload, GitHubIssuePayload } from '../types';

/**
 * GitHub Webhook Processor Strategy
 * Handles webhooks from GitHub (push, pull_request, issues, etc.)
 */
@Injectable()
export class GitHubProcessor implements WebhookProcessorStrategy {
    private readonly logger = new Logger(GitHubProcessor.name);
    readonly source = 'github';

    validate(event: string, payload: WebhookPayload): boolean {
        // GitHub webhooks typically have specific structure
        const validEvents = [
            'push', 'pull_request', 'issues', 'issue_comment',
            'create', 'delete', 'fork', 'star', 'watch',
            'release', 'deployment', 'workflow_run'
        ];

        if (!validEvents.includes(event)) {
            this.logger.warn(`Unknown GitHub event type: ${event}`);
        }

        return true;
    }

    async process(event: string, payload: WebhookPayload): Promise<ProcessedResult> {
        const actions: string[] = [];

        switch (event) {
            case 'push': {
                const pushPayload = payload as GitHubPushPayload;
                const branch = pushPayload.ref?.replace('refs/heads/', '') || 'unknown';
                const commits = pushPayload.commits?.length || 0;
                actions.push(`Processed push to ${branch} with ${commits} commits`);
                break;
            }

            case 'pull_request': {
                const prPayload = payload as GitHubPullRequestPayload;
                const prAction = prPayload.action || 'unknown';
                const prNumber = prPayload.number || 'unknown';
                actions.push(`Processed PR #${prNumber} action: ${prAction}`);
                break;
            }

            case 'issues': {
                const issuePayload = payload as GitHubIssuePayload;
                const issueAction = issuePayload.action || 'unknown';
                const issueNumber = issuePayload.issue?.number || 'unknown';
                actions.push(`Processed issue #${issueNumber} action: ${issueAction}`);
                break;
            }

            default:
                actions.push(`Processed GitHub event: ${event}`);
        }

        this.logger.log(`GitHub webhook processed: ${actions.join(', ')}`);

        const githubPayload = payload as GitHubPushPayload;
        return {
            success: true,
            message: `GitHub ${event} event processed`,
            data: {
                repository: githubPayload.repository?.full_name,
                sender: githubPayload.sender?.login,
            },
            actions,
        };
    }
}
