import Link from 'next/link';
import { canManageMembers } from '@baby-food/domain';
import { getOptionalUser } from '@/server/auth';
import { getMyMemberships } from '@/server/households';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { InviteForm } from '@/components/family/invite-form';
import { MemberRow } from '@/components/family/member-row';
import { messages } from '@/lib/i18n';

export default async function FamilyPage() {
  const user = await getOptionalUser();
  const memberships = await getMyMemberships();
  const household = memberships[0];

  if (!household || !user) {
    return <p className="text-content-muted">Kein Haushalt gefunden.</p>;
  }

  const canManage = canManageMembers(household.role);

  const supabase = createServerSupabaseClient();
  const { data: members } = await supabase.rpc('get_household_members', {
    p_household_id: household.householdId,
  });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{messages.household.members}</h1>
        <Link href="/einstellungen" className="text-sm text-secondary hover:underline">
          {messages.common.back}
        </Link>
      </div>
      <p className="text-sm text-content-muted">{household.householdName}</p>

      <div className="flex flex-col gap-2">
        {(members ?? []).map((m) => (
          <MemberRow
            key={m.user_id}
            householdId={household.householdId}
            userId={m.user_id}
            role={m.role}
            displayName={m.display_name ?? 'Mitglied'}
            isSelf={m.user_id === user.id}
            canManage={canManage}
          />
        ))}
      </div>

      {canManage && (
        <section className="card p-5">
          <h2 className="mb-3 text-base font-medium text-content">{messages.household.invite}</h2>
          <InviteForm householdId={household.householdId} />
        </section>
      )}
    </div>
  );
}
