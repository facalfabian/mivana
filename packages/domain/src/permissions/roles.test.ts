import { describe, it, expect } from 'vitest';
import { canRead, canWrite, canManageMembers, canManageBilling, isOwner } from './roles';

describe('roles', () => {
  it('viewer darf nur lesen', () => {
    expect(canRead('viewer')).toBe(true);
    expect(canWrite('viewer')).toBe(false);
    expect(canManageMembers('viewer')).toBe(false);
  });

  it('caregiver darf schreiben, aber nicht verwalten', () => {
    expect(canWrite('caregiver')).toBe(true);
    expect(canManageMembers('caregiver')).toBe(false);
    expect(canManageBilling('caregiver')).toBe(false);
  });

  it('owner darf alles', () => {
    expect(canWrite('owner')).toBe(true);
    expect(canManageMembers('owner')).toBe(true);
    expect(canManageBilling('owner')).toBe(true);
    expect(isOwner('owner')).toBe(true);
  });

  it('ohne Rolle keine Rechte', () => {
    expect(canRead(null)).toBe(false);
    expect(canWrite(undefined)).toBe(false);
  });
});
