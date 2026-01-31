import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { WebhooksRepository } from './webhooks.repository';
import { sha256Hex, stableStringify } from '../common/utils/hash';
import { encodeCursor, decodeCursor } from '../common/utils/cursor';
import { ulid } from 'ulid';
import { Prisma } from '@prisma/client';
import { ProcessorFactory, ProcessedResult } from './strategies';

const PRISMA_UNIQUE_CONSTRAINT_ERROR = 'P2002';

export interface CreateWebhookInput {
    source: string;
    event: string;
    payload: Record<string, unknown>;
}

export interface CreateWebhookResult {
    httpStatus: 201 | 200;
    body: {
        id?: string;
        message: string;
        duplicate?: boolean;
        processed?: ProcessedResult; // Strategy pattern result
    };
}

export interface ListWebhooksQuery {
    limit?: number;
    cursor?: string;
    source?: string;
    event?: string;
}

export interface WebhookDto {
    id: string;
    source: string;
    event: string;
    payload: Record<string, unknown>;
    receivedAt: Date;
}

export interface ListWebhooksResult {
    webhooks: WebhookDto[];
    count: number;
    nextCursor?: string;
}

@Injectable()
export class WebhooksService {
    private readonly logger = new Logger(WebhooksService.name);

    constructor(
        private readonly repository: WebhooksRepository,
        private readonly processorFactory: ProcessorFactory,
    ) { }

    /**
     * Creates a new webhook event with fast-path deduplication.
     * Uses Strategy Pattern to process based on source.
     */
    async createWebhook(
        input: CreateWebhookInput,
        xEventId?: string,
    ): Promise<CreateWebhookResult> {
        const { source, event, payload } = input;

        // Compute uniqueKey based on presence of x-event-id header
        const uniqueKey = xEventId
            ? `${source}:${xEventId}`
            : sha256Hex(`${source}:${event}:${stableStringify(payload)}`);

        const id = ulid();
        const receivedAt = new Date();

        try {
            // Attempt insert - let unique constraint handle dedup
            const created = await this.repository.createEvent({
                id,
                source,
                event,
                payload,
                receivedAt,
                uniqueKey,
            });

            // Process using Strategy Pattern
            const processed = await this.processorFactory.process(
                source,
                event,
                payload as Record<string, unknown>,
            );

            this.logger.log(
                `Webhook ${id} processed by ${source} strategy: ${processed.actions?.join(', ')}`,
            );

            return {
                httpStatus: 201,
                body: {
                    id: created.id,
                    message: 'Webhook event created successfully',
                    processed,
                },
            };
        } catch (error) {
            // Check if it's a unique constraint violation (duplicate)
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === PRISMA_UNIQUE_CONSTRAINT_ERROR
            ) {
                // Optional: fetch existing record to return its ID
                const existing = await this.repository.findByUniqueKey(uniqueKey);

                return {
                    httpStatus: 200,
                    body: {
                        id: existing?.id,
                        message: 'Duplicate event - already processed',
                        duplicate: true,
                    },
                };
            }

            // Re-throw other errors
            throw error;
        }
    }

    /**
     * Gets a webhook event by ID. Throws NotFoundException if not found.
     */
    async getWebhookById(id: string): Promise<WebhookDto> {
        const event = await this.repository.findById(id);

        if (!event) {
            throw new NotFoundException(`Webhook event with id "${id}" not found`);
        }

        return this.toDto(event);
    }

    /**
     * Lists webhook events with cursor-based pagination.
     */
    async listWebhooks(query: ListWebhooksQuery): Promise<ListWebhooksResult> {
        const limit = query.limit ?? 50;

        // Decode cursor if provided
        let cursor: { receivedAt: Date; id: string } | undefined;
        if (query.cursor) {
            cursor = decodeCursor(query.cursor);
        }

        // Fetch one extra to determine if there's a next page
        const events = await this.repository.listEvents({
            limit: limit + 1,
            cursor,
            filters: {
                source: query.source,
                event: query.event,
            },
        });

        const hasMore = events.length > limit;
        const items = hasMore ? events.slice(0, limit) : events;

        // Generate next cursor from last item if there are more
        let nextCursor: string | undefined;
        if (hasMore && items.length > 0) {
            const lastItem = items[items.length - 1];
            nextCursor = encodeCursor(lastItem.receivedAt, lastItem.id);
        }

        return {
            webhooks: items.map((e) => this.toDto(e)),
            count: items.length,
            nextCursor,
        };
    }

    private toDto(event: {
        id: string;
        source: string;
        event: string;
        payload: string;
        receivedAt: Date;
    }): WebhookDto {
        return {
            id: event.id,
            source: event.source,
            event: event.event,
            payload: JSON.parse(event.payload),
            receivedAt: event.receivedAt,
        };
    }
}
