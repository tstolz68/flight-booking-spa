import { SEGMENT_FEE, TAX_RATE, calculateTotal, formatCurrency } from '../utils/pricing.js';

describe('calculateTotal', () => {
  it('adds taxes and per-passenger segment fees to the fare subtotal', () => {
    expect(calculateTotal(100, 2)).toEqual({
      subtotal: 200,
      taxes: 200 * TAX_RATE + SEGMENT_FEE * 2, // 15 + 11.20
      total: 226.2,
    });
  });

  it('rounds every amount to the nearest cent', () => {
    expect(calculateTotal(89.99, 3)).toEqual({
      subtotal: 269.97,
      taxes: 37.05,
      total: 307.02,
    });
  });

  it.each([-1, Number.NaN])('rejects an invalid fare price of %p', (price) => {
    expect(() => calculateTotal(price, 1)).toThrow(RangeError);
  });

  it.each([0, 1.5, -2])('rejects an invalid passenger count of %p', (passengers) => {
    expect(() => calculateTotal(100, passengers)).toThrow('Passengers must be a positive whole number.');
  });
});

describe('formatCurrency', () => {
  it('formats amounts as US dollars', () => {
    expect(formatCurrency(1234.5)).toBe('$1,234.50');
  });
});
