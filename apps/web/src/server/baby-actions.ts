'use server';

import { revalidatePath } from 'next/cache';
import {
  babySchema,
  birthMeasurementValues,
  cmToMm,
  parseWeightInput,
  type BabyInput,
} from '@baby-food/validation';
import type { MeasurementContext, SexAtBirth } from '@baby-food/database-types';
import { messages } from '@/lib/i18n';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { requireUser } from './auth';
import type { ActionResult } from './feeding-actions';

function parseOptionalInt(raw: FormDataEntryValue | null): number | null {
  if (raw == null || raw === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.round(n) : null;
}

function parseCheckbox(raw: FormDataEntryValue | null): boolean {
  return raw === 'true' || raw === 'on';
}

function buildBabyInput(formData: FormData) {
  const birthWeightUnit = String(formData.get('birthWeightUnit') ?? 'kg') as 'g' | 'kg';
  const birthWeightRaw = parseOptionalInt(formData.get('birthWeight'));
  const birthLengthCm = parseOptionalInt(formData.get('birthLengthCm'));
  const birthHeadCm = parseOptionalInt(formData.get('birthHeadCm'));

  return {
    name: String(formData.get('name') ?? ''),
    dateOfBirth: new Date(String(formData.get('dateOfBirth') ?? '')),
    sexAtBirth: String(formData.get('sexAtBirth') ?? 'unspecified') as SexAtBirth,
    gestationalAgeWeeks: parseOptionalInt(formData.get('gestationalAgeWeeks')),
    gestationalAgeDays: parseOptionalInt(formData.get('gestationalAgeDays')),
    estimatedDueDate: formData.get('estimatedDueDate')
      ? new Date(String(formData.get('estimatedDueDate')))
      : null,
    targetDailyMl: parseOptionalInt(formData.get('targetDailyMl')),
    timezone: String(formData.get('timezone') || 'Europe/Berlin'),
    isActive: true,
    birthWeightUnknown: parseCheckbox(formData.get('birthWeightUnknown')),
    birthLengthUnknown: parseCheckbox(formData.get('birthLengthUnknown')),
    birthWeightGrams:
      birthWeightRaw != null ? parseWeightInput(birthWeightRaw, birthWeightUnit) : null,
    birthLengthMillimeters: birthLengthCm != null ? cmToMm(birthLengthCm) : null,
    birthHeadMillimeters: birthHeadCm != null ? cmToMm(birthHeadCm) : null,
  };
}

function babyRowFromInput(parsed: BabyInput) {
  return {
    name: parsed.name,
    date_of_birth: parsed.dateOfBirth.toISOString().slice(0, 10),
    sex_at_birth: parsed.sexAtBirth,
    gestational_age_weeks: parsed.gestationalAgeWeeks,
    gestational_age_days: parsed.gestationalAgeDays,
    estimated_due_date: parsed.estimatedDueDate
      ? parsed.estimatedDueDate.toISOString().slice(0, 10)
      : null,
    target_daily_ml: parsed.targetDailyMl,
    timezone: parsed.timezone,
  };
}

async function upsertBirthMeasurement(
  supabase: ReturnType<typeof createServerSupabaseClient>,
  babyId: string,
  userId: string,
  measuredOn: string,
  values: ReturnType<typeof birthMeasurementValues>,
): Promise<ActionResult> {
  if (!values) return { ok: true };

  const { data: existing } = await supabase
    .from('growth_measurements')
    .select('id')
    .eq('baby_id', babyId)
    .eq('measurement_context', 'birth')
    .maybeSingle();

  const payload = {
    baby_id: babyId,
    measured_on: measuredOn,
    weight_grams: values.weightGrams,
    length_millimeters: values.lengthMillimeters,
    head_circumference_millimeters: values.headCircumferenceMillimeters,
    measurement_context: 'birth' as MeasurementContext,
    created_by: userId,
  };

  if (existing?.id) {
    const { error } = await supabase
      .from('growth_measurements')
      .update({
        measured_on: measuredOn,
        weight_grams: values.weightGrams,
        length_millimeters: values.lengthMillimeters,
        head_circumference_millimeters: values.headCircumferenceMillimeters,
      })
      .eq('id', existing.id);
    if (error) return { ok: false, error: messages.errors.generic };
  } else {
    const { error } = await supabase.from('growth_measurements').insert(payload);
    if (error) return { ok: false, error: messages.errors.generic };
  }
  return { ok: true };
}

export async function createBabyAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireUser();
  const householdId = String(formData.get('householdId') ?? '');
  const parsed = babySchema.safeParse(buildBabyInput(formData));
  if (!parsed.success || !householdId) {
    return {
      ok: false,
      error: parsed.success ? messages.errors.generic : parsed.error.issues[0]?.message,
    };
  }

  const supabase = createServerSupabaseClient();
  const { data: babyRow, error } = await supabase
    .from('babies')
    .insert({ household_id: householdId, ...babyRowFromInput(parsed.data) })
    .select('id')
    .single();

  if (error || !babyRow) return { ok: false, error: messages.errors.generic };

  const birthValues = birthMeasurementValues(parsed.data);
  if (birthValues) {
    const birthResult = await upsertBirthMeasurement(
      supabase,
      babyRow.id,
      user.id,
      parsed.data.dateOfBirth.toISOString().slice(0, 10),
      birthValues,
    );
    if (!birthResult.ok) {
      await supabase.from('babies').delete().eq('id', babyRow.id);
      return birthResult;
    }
  }

  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function updateBabyAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireUser();
  const id = String(formData.get('id') ?? '');
  const parsed = babySchema.safeParse(buildBabyInput(formData));
  if (!parsed.success || !id) {
    return {
      ok: false,
      error: parsed.success ? messages.errors.generic : parsed.error.issues[0]?.message,
    };
  }

  const supabase = createServerSupabaseClient();
  const { error } = await supabase.from('babies').update(babyRowFromInput(parsed.data)).eq('id', id);
  if (error) return { ok: false, error: messages.errors.generic };

  const birthValues = birthMeasurementValues(parsed.data);
  const birthResult = await upsertBirthMeasurement(
    supabase,
    id,
    user.id,
    parsed.data.dateOfBirth.toISOString().slice(0, 10),
    birthValues,
  );
  if (!birthResult.ok) return birthResult;

  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function setBabyActiveAction(id: string, isActive: boolean): Promise<ActionResult> {
  await requireUser();
  const supabase = createServerSupabaseClient();
  const { error } = await supabase.from('babies').update({ is_active: isActive }).eq('id', id);
  if (error) return { ok: false, error: messages.errors.generic };
  revalidatePath('/', 'layout');
  return { ok: true };
}
