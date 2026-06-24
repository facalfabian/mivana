import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getOptionalUser } from '@/server/auth';
import { getMyMemberships } from '@/server/households';

/** Datenexport (DSGVO): liefert die Daten der zugänglichen Haushalte als JSON. */
export async function GET() {
  const user = await getOptionalUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const supabase = createServerSupabaseClient();
  const memberships = await getMyMemberships();
  const householdIds = memberships.map((m) => m.householdId);

  const { data: babies } = await supabase
    .from('babies')
    .select('*')
    .in('household_id', householdIds.length ? householdIds : ['00000000-0000-0000-0000-000000000000']);

  const babyIds = (babies ?? []).map((b) => b.id);
  const safeBabyIds = babyIds.length ? babyIds : ['00000000-0000-0000-0000-000000000000'];

  const [{ data: feedings }, { data: weights }] = await Promise.all([
    supabase.from('feeding_entries').select('*').in('baby_id', safeBabyIds),
    supabase.from('growth_measurements').select('*').in('baby_id', safeBabyIds),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    user: { id: user.id, email: user.email },
    memberships,
    babies: babies ?? [],
    feedings: feedings ?? [],
    weights: weights ?? [],
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="baby-food-export.json"',
    },
  });
}
