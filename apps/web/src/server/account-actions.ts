'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { canDeleteHousehold } from '@baby-food/domain';
import { messages } from '@/lib/i18n';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireUser } from './auth';
import { getMyRole } from './households';
import type { ActionResult } from './feeding-actions';

/** Löscht einen Haushalt (nur Owner). Cascade entfernt Babys/Mahlzeiten etc. */
export async function deleteHouseholdAction(householdId: string): Promise<ActionResult> {
  await requireUser();
  const role = await getMyRole(householdId);
  if (!canDeleteHousehold(role)) return { ok: false, error: messages.errors.forbidden };

  const supabase = createServerSupabaseClient();
  const { error } = await supabase.from('households').delete().eq('id', householdId);
  if (error) return { ok: false, error: messages.errors.generic };

  revalidatePath('/', 'layout');
  return { ok: true };
}

/** Löscht das eigene Konto endgültig (Service Role) und meldet ab. */
export async function deleteAccountAction(): Promise<void> {
  const user = await requireUser();
  const supabase = createServerSupabaseClient();
  await supabase.auth.signOut();

  const admin = createAdminClient();
  await admin.auth.admin.deleteUser(user.id);

  redirect('/');
}
