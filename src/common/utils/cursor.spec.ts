import { BadRequestException } from '@nestjs/common';
import { encodeCursor, decodeCursor } from './cursor';

describe('Cursor Utils', () => {
    describe('encodeCursor', () => {
        it('should encode date and id into base64 string', () => {
            const date = new Date('2024-01-15T10:30:00.000Z');
            const id = '01HN123ABC';
            const cursor = encodeCursor(date, id);

            expect(typeof cursor).toBe('string');
            expect(cursor.length).toBeGreaterThan(0);
        });

        it('should produce different cursors for different dates', () => {
            const date1 = new Date('2024-01-15T10:30:00.000Z');
            const date2 = new Date('2024-01-16T10:30:00.000Z');
            const id = '01HN123ABC';

            const cursor1 = encodeCursor(date1, id);
            const cursor2 = encodeCursor(date2, id);

            expect(cursor1).not.toBe(cursor2);
        });

        it('should produce different cursors for different ids', () => {
            const date = new Date('2024-01-15T10:30:00.000Z');

            const cursor1 = encodeCursor(date, '01HN123ABC');
            const cursor2 = encodeCursor(date, '01HN456DEF');

            expect(cursor1).not.toBe(cursor2);
        });
    });

    describe('decodeCursor', () => {
        it('should decode cursor back to original date and id', () => {
            const originalDate = new Date('2024-01-15T10:30:00.000Z');
            const originalId = '01HN123ABC';

            const cursor = encodeCursor(originalDate, originalId);
            const { receivedAt, id } = decodeCursor(cursor);

            expect(receivedAt.toISOString()).toBe(originalDate.toISOString());
            expect(id).toBe(originalId);
        });

        it('should handle ULID ids', () => {
            const date = new Date();
            const ulidId = '01HNV8XHCH4VG5NFD0VZY8F5HT';

            const cursor = encodeCursor(date, ulidId);
            const { id } = decodeCursor(cursor);

            expect(id).toBe(ulidId);
        });

        it('should throw BadRequestException for invalid base64', () => {
            expect(() => decodeCursor('invalid!!base64')).toThrow(BadRequestException);
        });

        it('should throw BadRequestException for missing separator', () => {
            const invalidCursor = Buffer.from('nodateseparatorhere').toString('base64');
            expect(() => decodeCursor(invalidCursor)).toThrow(BadRequestException);
        });

        it('should throw BadRequestException for invalid date', () => {
            const invalidCursor = Buffer.from('not-a-date|01HN123ABC').toString('base64');
            expect(() => decodeCursor(invalidCursor)).toThrow(BadRequestException);
        });

        it('should throw BadRequestException for missing id', () => {
            const invalidCursor = Buffer.from('2024-01-15T10:30:00.000Z|').toString('base64');
            expect(() => decodeCursor(invalidCursor)).toThrow(BadRequestException);
        });

        it('should handle ids containing pipe characters', () => {
            const date = new Date('2024-01-15T10:30:00.000Z');
            const idWithPipe = 'some|weird|id';

            const cursor = encodeCursor(date, idWithPipe);
            const { id } = decodeCursor(cursor);

            expect(id).toBe(idWithPipe);
        });
    });

    describe('roundtrip', () => {
        it('should maintain data integrity through encode/decode cycle', () => {
            const testCases = [
                { date: new Date('2024-01-01T00:00:00.000Z'), id: '01HN000000000000000000' },
                { date: new Date('2024-12-31T23:59:59.999Z'), id: 'ZZZZZZZZZZZZZZZZZZZZZZZZZZ' },
                { date: new Date(), id: '01HNV8XHCH4VG5NFD0VZY8F5HT' },
            ];

            for (const { date, id } of testCases) {
                const cursor = encodeCursor(date, id);
                const decoded = decodeCursor(cursor);

                expect(decoded.receivedAt.toISOString()).toBe(date.toISOString());
                expect(decoded.id).toBe(id);
            }
        });
    });
});
