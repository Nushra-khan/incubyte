import { describe, expect, it } from 'vitest';
import { categoryCode, formatPrice, paiseToRupees, rupeesToPaise } from './format';

describe('formatPrice', () => {
  it('formats paise as Indian rupees without decimals for whole amounts', () => {
    expect(formatPrice(120000)).toBe('₹1,200');
    expect(formatPrice(12000000)).toBe('₹1,20,000');
  });

  it('keeps paise when there are any', () => {
    expect(formatPrice(12050)).toBe('₹120.50');
  });

  it('shows free events as Free', () => {
    expect(formatPrice(0)).toBe('Free');
  });
});

describe('rupee and paise conversion', () => {
  it('converts rupees typed in a form to paise', () => {
    expect(rupeesToPaise('1200')).toBe(120000);
    expect(rupeesToPaise('99.99')).toBe(9999);
  });

  it('returns NaN for input that is not a number', () => {
    expect(rupeesToPaise('abc')).toBeNaN();
    expect(rupeesToPaise('')).toBeNaN();
  });

  it('converts paise back to a rupee string for editing', () => {
    expect(paiseToRupees(120000)).toBe('1200');
    expect(paiseToRupees(9999)).toBe('99.99');
  });
});

describe('categoryCode', () => {
  it('gives each category a three-letter board code', () => {
    expect(categoryCode('CONCERT')).toBe('CNC');
    expect(categoryCode('CONFERENCE')).toBe('CNF');
    expect(categoryCode('SPORTS')).toBe('SPT');
    expect(categoryCode('THEATRE')).toBe('THR');
  });
});
