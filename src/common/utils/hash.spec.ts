import { sha256Hex, stableStringify } from './hash';

describe('Hash Utils', () => {
    describe('sha256Hex', () => {
        it('should return consistent hash for the same input', () => {
            const input = 'test-input';
            const hash1 = sha256Hex(input);
            const hash2 = sha256Hex(input);
            expect(hash1).toBe(hash2);
        });

        it('should return different hash for different inputs', () => {
            const hash1 = sha256Hex('input-1');
            const hash2 = sha256Hex('input-2');
            expect(hash1).not.toBe(hash2);
        });

        it('should return 64-character hex string', () => {
            const hash = sha256Hex('any-input');
            expect(hash).toHaveLength(64);
            expect(hash).toMatch(/^[a-f0-9]+$/);
        });

        it('should handle empty string', () => {
            const hash = sha256Hex('');
            expect(hash).toHaveLength(64);
        });

        it('should handle unicode characters', () => {
            const hash = sha256Hex('日本語テスト');
            expect(hash).toHaveLength(64);
        });
    });

    describe('stableStringify', () => {
        it('should produce same output for identical objects', () => {
            const obj1 = { b: 2, a: 1 };
            const obj2 = { a: 1, b: 2 };
            expect(stableStringify(obj1)).toBe(stableStringify(obj2));
        });

        it('should sort object keys alphabetically', () => {
            const obj = { z: 1, a: 2, m: 3 };
            const result = stableStringify(obj);
            expect(result).toBe('{"a":2,"m":3,"z":1}');
        });

        it('should handle nested objects', () => {
            const obj1 = { outer: { b: 2, a: 1 } };
            const obj2 = { outer: { a: 1, b: 2 } };
            expect(stableStringify(obj1)).toBe(stableStringify(obj2));
        });

        it('should preserve array order', () => {
            const arr = [3, 1, 2];
            expect(stableStringify(arr)).toBe('[3,1,2]');
        });

        it('should handle arrays with objects', () => {
            const arr1 = [{ b: 2, a: 1 }];
            const arr2 = [{ a: 1, b: 2 }];
            expect(stableStringify(arr1)).toBe(stableStringify(arr2));
        });

        it('should handle null', () => {
            expect(stableStringify(null)).toBe('null');
        });

        it('should handle undefined', () => {
            expect(stableStringify(undefined)).toBeUndefined();
        });

        it('should handle primitives', () => {
            expect(stableStringify('string')).toBe('"string"');
            expect(stableStringify(123)).toBe('123');
            expect(stableStringify(true)).toBe('true');
        });

        it('should produce identical output for complex webhook payloads', () => {
            const payload1 = {
                repository: { name: 'repo', id: 123 },
                commits: [{ sha: 'abc', message: 'msg' }],
                ref: 'refs/heads/main',
            };
            const payload2 = {
                ref: 'refs/heads/main',
                repository: { id: 123, name: 'repo' },
                commits: [{ message: 'msg', sha: 'abc' }],
            };
            expect(stableStringify(payload1)).toBe(stableStringify(payload2));
        });
    });
});
