import { describe, it, expect } from 'vitest';
import { isInvitationExpired, isInvitationAcceptable } from './invitations';

describe('isInvitationExpired', () => {
  const now = new Date('2026-06-24T12:00:00Z');

  it('treats a past expiry as expired', () => {
    expect(isInvitationExpired('2026-06-23T12:00:00Z', now)).toBe(true);
  });

  it('treats a future expiry as not expired', () => {
    expect(isInvitationExpired('2026-06-25T12:00:00Z', now)).toBe(false);
  });

  it('treats the exact expiry moment as expired', () => {
    expect(isInvitationExpired('2026-06-24T12:00:00Z', now)).toBe(true);
  });
});

describe('isInvitationAcceptable', () => {
  const now = new Date('2026-06-24T12:00:00Z');

  it('accepts a fresh, unaccepted invitation', () => {
    expect(
      isInvitationAcceptable({ expiresAt: '2026-06-30T12:00:00Z', acceptedAt: null }, now),
    ).toBe(true);
  });

  it('rejects an already accepted invitation', () => {
    expect(
      isInvitationAcceptable(
        { expiresAt: '2026-06-30T12:00:00Z', acceptedAt: '2026-06-24T10:00:00Z' },
        now,
      ),
    ).toBe(false);
  });

  it('rejects an expired invitation', () => {
    expect(
      isInvitationAcceptable({ expiresAt: '2026-06-20T12:00:00Z', acceptedAt: null }, now),
    ).toBe(false);
  });
});
