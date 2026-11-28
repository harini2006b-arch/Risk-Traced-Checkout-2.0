import { describe, it, expect } from 'vitest';
import { parseQuantity, orderTotal } from '../../src/domain/cart';
import { validateOrder } from '../../src/domain/validation';
import { createReferenceGenerator, REFERENCE_PATTERN } from '../../src/domain/orderReference';
import { formatINR } from '../../src/domain/money';

describe('cart maths (integer paise)', () => {
  it('3 x 49.10 is exactly 147.30', () => expect(orderTotal({ 'cable-b': 3 })).toBe(14730));
  it('mixed cart A x2 + B x3 = 547.28', () => expect(formatINR(orderTotal({ 'widget-a': 2, 'cable-b': 3 }))).toBe('₹547.28'));
});
describe('parseQuantity', () => {
  it.each([['1', 1], ['99', 99], [' 7 ', 7]])('accepts %s', (raw, n) => expect(parseQuantity(raw)).toBe(n));
  it.each(['', '0', '-1', '1.5', '100', 'abc', '1e2'])('rejects "%s"', (raw) => expect(parseQuantity(raw)).toBeNull());
});
describe('validateOrder', () => {
  const ok = { name: 'A', email: 'a@b.co', address: 'x' };
  it('passes valid input', () => expect(validateOrder({ 'widget-a': 1 }, ok)).toEqual({}));
  it('flags empty cart', () => expect(validateOrder({}, ok).cart).toBeDefined());
  it('treats whitespace-only name as blank', () => expect(validateOrder({ 'widget-a': 1 }, { ...ok, name: '   ' }).name).toBeDefined());
  it('rejects bad email', () => expect(validateOrder({ 'widget-a': 1 }, { ...ok, email: 'abc' }).email).toBeDefined());
});
describe('order reference', () => {
  it('is exact with injected clock/entropy and increments', () => {
    const gen = createReferenceGenerator({ now: () => new Date('2026-11-27T10:00:00Z'), entropy: () => 0 });
    expect(gen()).toBe('ORD-261127-0001-00');
    expect(gen()).toBe('ORD-261127-0002-00');
  });
  it('matches the public pattern', () => {
    const gen = createReferenceGenerator({ now: () => new Date(), entropy: () => 1295 });
    expect(gen()).toMatch(REFERENCE_PATTERN);
  });
});
