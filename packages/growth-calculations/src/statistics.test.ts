import { describe, it, expect } from 'vitest';
import {
  normalCdf,
  normalInverseCdf,
  percentileToZScore,
  zScoreToPercentile,
} from './statistics';

describe('normalCdf', () => {
  it('returns 0.5 at z=0', () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 6);
  });

  it('matches known values', () => {
    expect(normalCdf(1.96)).toBeCloseTo(0.975, 3);
    expect(normalCdf(-1.96)).toBeCloseTo(0.025, 3);
    expect(normalCdf(1)).toBeCloseTo(0.8413, 3);
  });
});

describe('normalInverseCdf', () => {
  it('is 0 at p=0.5', () => {
    expect(normalInverseCdf(0.5)).toBeCloseTo(0, 6);
  });

  it('matches known quantiles', () => {
    expect(normalInverseCdf(0.975)).toBeCloseTo(1.96, 3);
    expect(normalInverseCdf(0.025)).toBeCloseTo(-1.96, 3);
  });

  it('throws outside (0,1)', () => {
    expect(() => normalInverseCdf(0)).toThrow();
    expect(() => normalInverseCdf(1)).toThrow();
  });
});

describe('round trip', () => {
  it('zScoreToPercentile and percentileToZScore are inverse', () => {
    for (const z of [-2, -1, -0.5, 0.5, 1, 2]) {
      const p = zScoreToPercentile(z);
      expect(percentileToZScore(p)).toBeCloseTo(z, 4);
    }
  });

  it('maps 3rd/50th/97th percentiles to expected z-scores', () => {
    expect(percentileToZScore(50)).toBeCloseTo(0, 6);
    expect(percentileToZScore(97.7)).toBeCloseTo(2, 2);
    expect(percentileToZScore(2.3)).toBeCloseTo(-2, 2);
  });
});
