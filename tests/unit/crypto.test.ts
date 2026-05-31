import { signPayload, safeCompare, generateToken } from '../../src/utils/crypto';

describe('crypto utils', () => {
  describe('generateToken()', () => {
    it('returns a hex string of correct length', () => {
      const token = generateToken(32);
      expect(token).toHaveLength(64); // 32 bytes → 64 hex chars
    });

    it('returns unique tokens on each call', () => {
      const a = generateToken();
      const b = generateToken();
      expect(a).not.toBe(b);
    });
  });

  describe('signPayload()', () => {
    it('returns a v1= prefixed HMAC signature', () => {
      const sig = signPayload('secret', '1700000000', '{"type":"test"}');
      expect(sig).toMatch(/^v1=[a-f0-9]{64}$/);
    });

    it('is deterministic for identical inputs', () => {
      const a = signPayload('s', 'ts', 'body');
      const b = signPayload('s', 'ts', 'body');
      expect(a).toBe(b);
    });

    it('differs when secret changes', () => {
      const a = signPayload('secret-a', 'ts', 'body');
      const b = signPayload('secret-b', 'ts', 'body');
      expect(a).not.toBe(b);
    });

    it('differs when timestamp changes', () => {
      const a = signPayload('secret', '100', 'body');
      const b = signPayload('secret', '200', 'body');
      expect(a).not.toBe(b);
    });
  });

  describe('safeCompare()', () => {
    it('returns true for equal strings', () => {
      expect(safeCompare('hello', 'hello')).toBe(true);
    });

    it('returns false for unequal strings of same length', () => {
      expect(safeCompare('hello', 'world')).toBe(false);
    });

    it('returns false for strings of different length', () => {
      expect(safeCompare('short', 'longerstring')).toBe(false);
    });
  });
});
