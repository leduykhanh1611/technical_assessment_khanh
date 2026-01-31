import { createHash } from 'crypto';

/**
 * Computes SHA-256 hash of a string and returns hex-encoded result
 */
export function sha256Hex(input: string): string {
    return createHash('sha256').update(input, 'utf8').digest('hex');
}

/**
 * Produces deterministic JSON string with sorted object keys recursively.
 * Arrays maintain their order, objects have keys sorted alphabetically.
 */
export function stableStringify(obj: unknown): string {
    return JSON.stringify(sortObjectKeys(obj));
}

function sortObjectKeys(value: unknown): unknown {
    if (value === null || value === undefined) {
        return value;
    }

    if (Array.isArray(value)) {
        return value.map(sortObjectKeys);
    }

    if (typeof value === 'object') {
        const sorted: Record<string, unknown> = {};
        const keys = Object.keys(value as Record<string, unknown>).sort();
        for (const key of keys) {
            sorted[key] = sortObjectKeys((value as Record<string, unknown>)[key]);
        }
        return sorted;
    }

    return value;
}
