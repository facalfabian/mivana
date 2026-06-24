'use server';

import { revalidatePath } from 'next/cache';
import {
  cmToMm,
  growthMeasurementSchema,
  parseWeightInput,
} from '@baby-food/validation';
import { messages } from '@/lib/i18n';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { requireUser } from './auth';
import type { ActionResult } from './feeding-actions';

function parseGrowthInput(formData: FormData) {
  const weightUnit = String(formData.get('weightUnit') ?? 'kg') as 'g' | 'kg';
  const weightRaw = formData.get('weight');
  const lengthCm = formData.get('lengthCm');
  const headCm = formData.get('headCm');

  return {
    babyId: String(formData.get('babyId') ?? ''),
    measuredOn: new Date(String(formData.get('measuredOn') ?? '')),
    weightGrams:
      weightRaw && weightRaw !== ''
        ? parseWeightInput(Number(weightRaw), weightUnit)
        : null,
    lengthMillimeters:
      lengthCm && lengthCm !== '' ? cmToMm(Number(lengthCm)) : null,
    headCircumferenceMillimeters:
      headCm && headCm !== '' ? cmToMm(Number(headCm)) : null,
    measurementContext: String(formData.get('measurementContext') ?? 'home'),
    note: String(formData.get('note') ?? '') || null,
    confirmFutureDate: formData.get('confirmFutureDate') === 'true',
  };
}

export async function createGrowthMeasurementAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = growthMeasurementSchema.safeParse(parseGrowthInput(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? messages.errors.generic };
  }

  const supabase = createServerSupabaseClient();
  const { error } = await supabase.from('growth_measurements').insert({
    baby_id: parsed.data.babyId,
    measured_on: parsed.data.measuredOn.toISOString().slice(0, 10),
    weight_grams: parsed.data.weightGrams,
    length_millimeters: parsed.data.lengthMillimeters,
    head_circumference_millimeters: parsed.data.headCircumferenceMillimeters,
    measurement_context: parsed.data.measurementContext,
    note: parsed.data.note,
    created_by: user.id,
  });
  if (error) return { ok: false, error: messages.errors.generic };

  revalidatePath('/wachstum');
  revalidatePath('/uebersicht');
  return { ok: true };
}

export async function updateGrowthMeasurementAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  await requireUser();
  const id = String(formData.get('id') ?? '');
  const parsed = growthMeasurementSchema.safeParse(parseGrowthInput(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? messages.errors.generic };
  }
  if (!id) {
    return { ok: false, error: messages.errors.generic };
  }

  const supabase = createServerSupabaseClient();
  const { error } = await supabase
    .from('growth_measurements')
    .update({
      measured_on: parsed.data.measuredOn.toISOString().slice(0, 10),
      weight_grams: parsed.data.weightGrams,
      length_millimeters: parsed.data.lengthMillimeters,
      head_circumference_millimeters: parsed.data.headCircumferenceMillimeters,
      measurement_context: parsed.data.measurementContext,
      note: parsed.data.note,
    })
    .eq('id', id);
  if (error) return { ok: false, error: messages.errors.generic };

  revalidatePath('/wachstum');
  return { ok: true };
}

export async function deleteGrowthMeasurementAction(id: string): Promise<ActionResult> {
  await requireUser();
  const supabase = createServerSupabaseClient();

  const { data: row } = await supabase
    .from('growth_measurements')
    .select('measurement_context')
    .eq('id', id)
    .maybeSingle();

  if (row?.measurement_context === 'birth') {
    return { ok: false, error: 'Der Geburtseintrag kann über die Babyverwaltung bearbeitet werden.' };
  }

  const { error } = await supabase.from('growth_measurements').delete().eq('id', id);
  if (error) return { ok: false, error: messages.errors.generic };

  revalidatePath('/wachstum');
  return { ok: true };
}

/** @deprecated */
export const createWeightAction = createGrowthMeasurementAction;
export const deleteWeightAction = deleteGrowthMeasurementAction;
