import type { HouseholdRole } from '@baby-food/database-types';

/** Rollen-/Berechtigungsmodell (spiegelt die RLS-Regeln in der App-Schicht). */

/** Lesen: alle Mitglieder. */
export function canRead(role: HouseholdRole | null | undefined): boolean {
  return role === 'owner' || role === 'caregiver' || role === 'viewer';
}

/** Schreiben (Mahlzeiten, Gewicht, Babys): Owner & Caregiver. */
export function canWrite(role: HouseholdRole | null | undefined): boolean {
  return role === 'owner' || role === 'caregiver';
}

/** Mitglieder/Rollen verwalten: nur Owner. */
export function canManageMembers(role: HouseholdRole | null | undefined): boolean {
  return role === 'owner';
}

/** Abo verwalten: nur Owner. */
export function canManageBilling(role: HouseholdRole | null | undefined): boolean {
  return role === 'owner';
}

/** Haushalt löschen: nur Owner. */
export function canDeleteHousehold(role: HouseholdRole | null | undefined): boolean {
  return role === 'owner';
}

export function isOwner(role: HouseholdRole | null | undefined): boolean {
  return role === 'owner';
}
