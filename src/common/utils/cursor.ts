import { BadRequestException } from '@nestjs/common';

const CURSOR_SEPARATOR = '|';

/**
 * Encodes cursor from receivedAt timestamp and id
 * Format: base64(receivedAt.toISOString() + "|" + id)
 */
export function encodeCursor(receivedAt: Date, id: string): string {
    const raw = `${receivedAt.toISOString()}${CURSOR_SEPARATOR}${id}`;
    return Buffer.from(raw, 'utf8').toString('base64');
}

/**
 * Decodes cursor back to receivedAt and id
 * Throws BadRequestException if cursor format is invalid
 */
export function decodeCursor(cursor: string): { receivedAt: Date; id: string } {
    try {
        const raw = Buffer.from(cursor, 'base64').toString('utf8');
        const separatorIndex = raw.indexOf(CURSOR_SEPARATOR);

        if (separatorIndex === -1) {
            throw new BadRequestException('Invalid cursor format: missing separator');
        }

        const receivedAtStr = raw.substring(0, separatorIndex);
        const id = raw.substring(separatorIndex + 1);

        if (!id) {
            throw new BadRequestException('Invalid cursor format: missing id');
        }

        const receivedAt = new Date(receivedAtStr);
        if (isNaN(receivedAt.getTime())) {
            throw new BadRequestException('Invalid cursor format: invalid date');
        }

        return { receivedAt, id };
    } catch (error) {
        if (error instanceof BadRequestException) {
            throw error;
        }
        throw new BadRequestException('Invalid cursor format');
    }
}
