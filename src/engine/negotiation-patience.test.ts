import { describe, expect, it } from 'vitest';
import { negotiationPatience } from './transfers';

describe('dynamic seller patience', () => {
  it('counts repeated or worsening offers against patience', () => {
    const neg = { attempts: 0 };
    expect(negotiationPatience(neg, 0.7, 0.6)).toBe(false);
    expect(negotiationPatience(neg, 0.7, 0.6)).toBe(false);
    expect(negotiationPatience(neg, 0.65, 0.6)).toBe(false);
    expect(neg.attempts).toBe(3);
  });
  it('restores patience for meaningful credible improvements', () => {
    const neg = { attempts: 2, bestFeeRatio: 0.7 };
    expect(negotiationPatience(neg, 0.8, 0.6)).toBe(true);
    expect(neg.attempts).toBe(1);
    expect(neg.bestFeeRatio).toBe(0.8);
    expect(negotiationPatience(neg, 0.8, 0.6)).toBe(false);
    expect(neg.attempts).toBe(2);
  });
  it('does not reward improvements that remain below the rejection threshold', () => {
    const neg = { attempts: 1, bestFeeRatio: 0.2 };
    expect(negotiationPatience(neg, 0.4, 0.6)).toBe(false);
    expect(neg.attempts).toBe(2);
  });
});
