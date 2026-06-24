import { describe, it, expect } from 'vitest';
import { hasActiveAccess, mapStripeStatus } from './entitlement';

const now = new Date('2026-01-15T00:00:00.000Z');

describe('hasActiveAccess', () => {
  it('gewährt Zugriff bei active ohne Periodenende', () => {
    expect(hasActiveAccess({ status: 'active', currentPeriodEnd: null }, now)).toBe(true);
  });

  it('gewährt Zugriff bei trialing in laufender Periode', () => {
    expect(
      hasActiveAccess(
        { status: 'trialing', currentPeriodEnd: new Date('2026-02-01T00:00:00Z') },
        now,
      ),
    ).toBe(true);
  });

  it('verweigert Zugriff bei abgelaufener Periode', () => {
    expect(
      hasActiveAccess(
        { status: 'active', currentPeriodEnd: new Date('2026-01-01T00:00:00Z') },
        now,
      ),
    ).toBe(false);
  });

  it('verweigert Zugriff bei cancelled/expired', () => {
    expect(hasActiveAccess({ status: 'cancelled', currentPeriodEnd: null }, now)).toBe(false);
    expect(hasActiveAccess({ status: 'expired', currentPeriodEnd: null }, now)).toBe(false);
    expect(hasActiveAccess({ status: null, currentPeriodEnd: null }, now)).toBe(false);
  });
});

describe('mapStripeStatus', () => {
  it('bildet Stripe-Status korrekt ab', () => {
    expect(mapStripeStatus('active')).toBe('active');
    expect(mapStripeStatus('trialing')).toBe('trialing');
    expect(mapStripeStatus('past_due')).toBe('past_due');
    expect(mapStripeStatus('unpaid')).toBe('past_due');
    expect(mapStripeStatus('canceled')).toBe('cancelled');
    expect(mapStripeStatus('incomplete_expired')).toBe('expired');
    expect(mapStripeStatus('something_else')).toBe('expired');
  });
});
