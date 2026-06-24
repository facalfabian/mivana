import { z } from 'zod';
import { HOUSEHOLD_ROLES } from '@baby-food/database-types';

export const householdSchema = z.object({
  name: z.string().trim().min(1, 'Bitte einen Namen angeben.').max(80),
});

export type HouseholdInput = z.infer<typeof householdSchema>;

/** Rollen, die eingeladen werden dürfen (Owner wird nicht eingeladen). */
const invitableRoles = HOUSEHOLD_ROLES.filter((r) => r !== 'owner') as ['caregiver', 'viewer'];

export const inviteSchema = z.object({
  householdId: z.string().uuid(),
  email: z.string().trim().toLowerCase().email('Bitte eine gültige E-Mail-Adresse angeben.'),
  role: z.enum(invitableRoles).default('caregiver'),
});

export type InviteInput = z.infer<typeof inviteSchema>;

export const updateMemberRoleSchema = z.object({
  householdId: z.string().uuid(),
  userId: z.string().uuid(),
  role: z.enum(HOUSEHOLD_ROLES),
});

export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
