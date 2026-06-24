'use server';

import { randomBytes, createHash } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { inviteSchema, updateMemberRoleSchema } from '@baby-food/validation';
import { canManageMembers } from '@baby-food/domain';
import { messages } from '@/lib/i18n';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { requireUser } from './auth';
import { getMyRole } from './households';
import type { ActionResult } from './feeding-actions';

const INVITE_TTL_DAYS = 7;

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export interface InviteResult extends ActionResult {
  inviteUrl?: string;
}

/** Lädt ein Mitglied ein. Token wird nur als Hash gespeichert. */
export async function inviteMemberAction(
  _prev: InviteResult,
  formData: FormData,
): Promise<InviteResult> {
  const user = await requireUser();
  const parsed = inviteSchema.safeParse({
    householdId: String(formData.get('householdId') ?? ''),
    email: String(formData.get('email') ?? ''),
    role: String(formData.get('role') ?? 'caregiver'),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };

  const role = await getMyRole(parsed.data.householdId);
  if (!canManageMembers(role)) return { ok: false, error: messages.errors.forbidden };

  const token = randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const supabase = createServerSupabaseClient();
  const { error } = await supabase.from('household_invitations').insert({
    household_id: parsed.data.householdId,
    email: parsed.data.email,
    role: parsed.data.role,
    token_hash: tokenHash,
    expires_at: expiresAt,
    invited_by: user.id,
  });
  if (error) return { ok: false, error: messages.errors.generic };

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  // Klartext-Token nur einmalig zur Weitergabe zurückgeben (nie gespeichert).
  const inviteUrl = `${appUrl}/einladung/${token}`;

  revalidatePath('/einstellungen/familie');
  return { ok: true, inviteUrl };
}

export async function updateMemberRoleAction(
  householdId: string,
  userId: string,
  role: 'owner' | 'caregiver' | 'viewer',
): Promise<ActionResult> {
  await requireUser();
  const parsed = updateMemberRoleSchema.safeParse({ householdId, userId, role });
  if (!parsed.success) return { ok: false, error: messages.errors.generic };

  const myRole = await getMyRole(householdId);
  if (!canManageMembers(myRole)) return { ok: false, error: messages.errors.forbidden };

  const supabase = createServerSupabaseClient();
  const { error } = await supabase
    .from('household_members')
    .update({ role: parsed.data.role })
    .eq('household_id', householdId)
    .eq('user_id', userId);
  if (error) return { ok: false, error: messages.errors.generic };

  revalidatePath('/einstellungen/familie');
  return { ok: true };
}

export async function removeMemberAction(
  householdId: string,
  userId: string,
): Promise<ActionResult> {
  await requireUser();
  const myRole = await getMyRole(householdId);
  if (!canManageMembers(myRole)) return { ok: false, error: messages.errors.forbidden };

  const supabase = createServerSupabaseClient();
  const { error } = await supabase
    .from('household_members')
    .delete()
    .eq('household_id', householdId)
    .eq('user_id', userId);
  if (error) return { ok: false, error: messages.errors.generic };

  revalidatePath('/einstellungen/familie');
  return { ok: true };
}

export async function leaveHouseholdAction(householdId: string): Promise<ActionResult> {
  const user = await requireUser();
  const supabase = createServerSupabaseClient();
  const { error } = await supabase
    .from('household_members')
    .delete()
    .eq('household_id', householdId)
    .eq('user_id', user.id);
  if (error) return { ok: false, error: messages.errors.generic };

  revalidatePath('/', 'layout');
  return { ok: true };
}

/** Nimmt eine Einladung über das Klartext-Token an (Hash-Abgleich in der DB-RPC). */
export async function acceptInvitationAction(token: string): Promise<void> {
  await requireUser();
  const supabase = createServerSupabaseClient();
  const { error } = await supabase.rpc('accept_invitation', { p_token_hash: hashToken(token) });
  if (error) {
    redirect('/uebersicht?einladung=ungueltig');
  }
  redirect('/uebersicht?einladung=ok');
}
