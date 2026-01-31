import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { WebhookEvent, Prisma } from '@prisma/client';

export interface CreateEventParams {
    id: string;
    source: string;
    event: string;
    payload: Record<string, unknown>;
    receivedAt?: Date;
    uniqueKey: string;
}

export interface ListEventsParams {
    limit: number;
    cursor?: { receivedAt: Date; id: string };
    filters?: { source?: string; event?: string };
}

@Injectable()
export class WebhooksRepository {
    constructor(private readonly prisma: PrismaService) { }

    /**
     * Creates a new webhook event.
     * If uniqueKey violates unique constraint, the Prisma error is thrown.
     */
    async createEvent(params: CreateEventParams): Promise<WebhookEvent> {
        const { id, source, event, payload, receivedAt, uniqueKey } = params;

        return this.prisma.webhookEvent.create({
            data: {
                id,
                source,
                event,
                payload: JSON.stringify(payload),
                receivedAt: receivedAt ?? new Date(),
                uniqueKey,
            },
        });
    }

    /**
     * Finds a webhook event by id. Returns null if not found.
     */
    async findById(id: string): Promise<WebhookEvent | null> {
        return this.prisma.webhookEvent.findUnique({
            where: { id },
        });
    }

    /**
     * Finds a webhook event by uniqueKey. Returns null if not found.
     */
    async findByUniqueKey(uniqueKey: string): Promise<WebhookEvent | null> {
        return this.prisma.webhookEvent.findUnique({
            where: { uniqueKey },
        });
    }

    /**
     * Lists webhook events with cursor-based pagination.
     * Ordered by receivedAt DESC, id DESC.
     * Cursor uses seek method: (receivedAt < cursor.receivedAt) OR (receivedAt = cursor.receivedAt AND id < cursor.id)
     */
    async listEvents(params: ListEventsParams): Promise<WebhookEvent[]> {
        const { limit, cursor, filters } = params;

        const where: Prisma.WebhookEventWhereInput = {};

        // Apply source/event filters
        if (filters?.source) {
            where.source = filters.source;
        }
        if (filters?.event) {
            where.event = filters.event;
        }

        // Apply cursor-based pagination (seek method)
        if (cursor) {
            where.OR = [
                { receivedAt: { lt: cursor.receivedAt } },
                {
                    AND: [{ receivedAt: cursor.receivedAt }, { id: { lt: cursor.id } }],
                },
            ];
        }

        return this.prisma.webhookEvent.findMany({
            where,
            orderBy: [{ receivedAt: 'desc' }, { id: 'desc' }],
            take: limit,
        });
    }
}
