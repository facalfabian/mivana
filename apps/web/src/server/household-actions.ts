'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { householdSchema, babySchema, birthMeasurementValues, cmToMm, parseWeightInput } from '@baby-food/validation';
import { SCHEDULE_MODES, type ScheduleMode, type SexAtBirth } from '@baby-food/database-types';
import { messages } from '@/lib/i18n';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { requireUser } from './auth';
import type { ActionResult } from './feeding-actions';

/**
 * Onboarding-Abschluss: Haushalt (RPC, atomar) + erstes Baby + optionaler
 * Zeitplan. Bewusst tolerant – einzelne Schritte können später nachgeholt werden.
 */
export async function completeOnboardingAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireUser();
  const supabase = createServerSupabaseClient();

  const household = householdSchema.safeParse({ name: formData.get('householdName') });

  const birthWeightUnit = String(formData.get('birthWeightUnit') ?? 'kg') as 'g' | 'kg';
  const birthWeightRaw = formData.get('birthWeight');
  const birthLengthCm = formData.get('birthLengthCm');

  const baby = babySchema.safeParse({
    name: String(formData.get('babyName') ?? ''),
    dateOfBirth: new Date(String(formData.get('dateOfBirth') ?? '')),
    sexAtBirth: String(formData.get('sexAtBirth') ?? 'unspecified') as SexAtBirth,
    timezone: String(formData.get('timezone') || 'Europe/Berlin'),
    isActive: true,
    birthWeightUnknown: formData.get('birthWeightUnknown') === 'true',
    birthLengthUnknown: formData.get('birthLengthUnknown') === 'true',
    birthWeightGrams:
      birthWeightRaw && birthWeightRaw !== ''
        ? parseWeightInput(Number(birthWeightRaw), birthWeightUnit)
        : null,
    birthLengthMillimeters:
      birthLengthCm && birthLengthCm !== '' ? cmToMm(Number(birthLengthCm)) : null,
    birthHeadMillimeters: null,
  });

  if (!household.success) return { ok: false, error: household.error.issues[0]?.message };
  if (!baby.success) return { ok: false, error: baby.error.issues[0]?.message };

  const { data: householdId, error: rpcError } = await supabase.rpc('create_household', {
    p_name: household.data.name,
  });
  if (rpcError || !householdId) return { ok: false, error: messages.errors.generic };

  const { data: babyRow, error: babyError } = await supabase
    .from('babies')
    .insert({
      household_id: householdId as unknown as string,
      name: baby.data.name,
      date_of_birth: baby.data.dateOfBirth.toISOString().slice(0, 10),
      sex_at_birth: baby.data.sexAtBirth,
      timezone: baby.data.timezone,
    })
    .select('id')
    .single();
  if (babyError || !babyRow) return { ok: false, error: messages.errors.generic };

  const birthValues = birthMeasurementValues(baby.data);
  if (birthValues) {
    const { error: growthError } = await supabase.from('growth_measurements').insert({
      baby_id: babyRow.id,
      measured_on: baby.data.dateOfBirth.toISOString().slice(0, 10),
      weight_grams: birthValues.weightGrams,
      length_millimeters: birthValues.lengthMillimeters,
      head_circumference_millimeters: birthValues.headCircumferenceMillimeters,
      measurement_context: 'birth',
      created_by: user.id,
    });
    if (growthError) {
      await supabase.from('babies').delete().eq('id', babyRow.id);
      return { ok: false, error: messages.errors.generic };
    }
  }

  const modeRaw = String(formData.get('reminderMode') ?? '');
  const mode = (SCHEDULE_MODES as readonly string[]).includes(modeRaw)
    ? (modeRaw as ScheduleMode)
    : null;

  if (mode) {
    const intervalMinutes = mode === 'interval' ? Number(formData.get('intervalMinutes') || 180) : null;
    await supabase.from('feeding_schedules').insert({
      baby_id: babyRow.id,
      mode,
      interval_minutes: intervalMinutes,
      reminder_minutes_before: Number(formData.get('reminderMinutesBefore') || 10),
      reminder_enabled: formData.get('reminderEnabled') !== 'false',
    });
  }

  await supabase
    .from('profiles')
    .update({ onboarding_completed_at: new Date().toISOString() })
    .eq('id', user.id);

  revalidatePath('/', 'layout');
  redirect('/uebersicht');
}

export async function createHouseholdAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  await requireUser();
  const parsed = householdSchema.safeParse({ name: formData.get('name') });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };

  const supabase = createServerSupabaseClient();
  const { error } = await supabase.rpc('create_household', { p_name: parsed.data.name });
  if (error) return { ok: false, error: messages.errors.generic };

  revalidatePath('/', 'layout');
  return { ok: true };
}
