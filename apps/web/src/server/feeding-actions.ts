'use server';

import { revalidatePath } from 'next/cache';
import { feedingEntrySchema, feedingEntryUpdateSchema } from '@baby-food/validation';
import { messages } from '@/lib/i18n';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { requireUser } from './auth';
import { rescheduleIntervalReminder } from './notifications';

export interface ActionResult {
  ok: boolean;
  error?: string;
}

function parseAmount(value: FormDataEntryValue | null): number | undefined {
  if (value == null || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function buildInput(formData: FormData) {
  const feedType = String(formData.get('feedType') ?? '');
  return {
    babyId: String(formData.get('babyId') ?? ''),
    occurredAt: new Date(String(formData.get('occurredAt') ?? '')),
    amountMl: parseAmount(formData.get('amountMl')) ?? Number.NaN,
    feedType,
    breastMilkMl: feedType === 'mixed' ? parseAmount(formData.get('breastMilkMl')) ?? null : null,
    formulaMl: feedType === 'mixed' ? parseAmount(formData.get('formulaMl')) ?? null : null,
    note: (formData.get('note') as string) || undefined,
    confirmFuture: formData.get('confirmFuture') === 'true',
  };
}

export async function createFeedingAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireUser();
  const input = buildInput(formData);
  const parsed = feedingEntrySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? messages.errors.generic };
  }

  if (parsed.data.occurredAt.getTime() > Date.now() && !parsed.data.confirmFuture) {
    return { ok: false, error: messages.feeding.futureConfirm };
  }

  const supabase = createServerSupabaseClient();
  const { data: baby } = await supabase
    .from('babies')
    .select('*')
    .eq('id', parsed.data.babyId)
    .maybeSingle();
  if (!baby) return { ok: false, error: messages.errors.notFound };

  const { error } = await supabase.from('feeding_entries').insert({
    baby_id: parsed.data.babyId,
    created_by: user.id,
    occurred_at: parsed.data.occurredAt.toISOString(),
    amount_ml: parsed.data.amountMl,
    feed_type: parsed.data.feedType,
    breast_milk_ml: parsed.data.breastMilkMl ?? null,
    formula_ml: parsed.data.formulaMl ?? null,
    note: parsed.data.note ?? null,
  });
  if (error) return { ok: false, error: messages.errors.generic };

  // Phase 8: Intervall-Reminder neu planen
  await rescheduleIntervalReminder(baby, baby.household_id, parsed.data.occurredAt);

  revalidatePath('/uebersicht');
  revalidatePath('/uebersicht');
  return { ok: true };
}

export async function updateFeedingAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  await requireUser();
  const input = { ...buildInput(formData), id: String(formData.get('id') ?? '') };
  const parsed = feedingEntryUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? messages.errors.generic };
  }

  const supabase = createServerSupabaseClient();
  const { error } = await supabase
    .from('feeding_entries')
    .update({
      occurred_at: parsed.data.occurredAt.toISOString(),
      amount_ml: parsed.data.amountMl,
      feed_type: parsed.data.feedType,
      breast_milk_ml: parsed.data.breastMilkMl ?? null,
      formula_ml: parsed.data.formulaMl ?? null,
      note: parsed.data.note ?? null,
    })
    .eq('id', parsed.data.id);
  if (error) return { ok: false, error: messages.errors.generic };

  revalidatePath('/uebersicht');
  revalidatePath('/uebersicht');
  return { ok: true };
}

export async function deleteFeedingAction(id: string): Promise<ActionResult> {
  await requireUser();
  const supabase = createServerSupabaseClient();
  const { error } = await supabase.from('feeding_entries').delete().eq('id', id);
  if (error) return { ok: false, error: messages.errors.generic };
  revalidatePath('/uebersicht');
  revalidatePath('/uebersicht');
  return { ok: true };
}
