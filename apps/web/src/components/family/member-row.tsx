'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { HouseholdRole } from '@baby-food/database-types';
import { updateMemberRoleAction, removeMemberAction } from '@/server/member-actions';
import { messages } from '@/lib/i18n';

export function MemberRow({
  householdId,
  userId,
  role,
  displayName,
  isSelf,
  canManage,
}: {
  householdId: string;
  userId: string;
  role: HouseholdRole;
  displayName: string;
  isSelf: boolean;
  canManage: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className="card flex items-center justify-between gap-3 p-4">
      <div>
        <p className="text-base font-medium text-content">
          {displayName} {isSelf && <span className="text-content-muted">(du)</span>}
        </p>
        <p className="text-sm text-content-muted">
          {role === 'owner'
            ? messages.household.roleOwner
            : role === 'caregiver'
              ? messages.household.roleCaregiver
              : messages.household.roleViewer}
        </p>
      </div>

      {canManage && !isSelf && (
        <div className="flex items-center gap-2">
          <select
            className="min-h-10 rounded-md border border-content-muted/30 bg-card px-2 text-sm"
            value={role}
            disabled={pending}
            onChange={(e) =>
              startTransition(async () => {
                await updateMemberRoleAction(
                  householdId,
                  userId,
                  e.target.value as 'owner' | 'caregiver' | 'viewer',
                );
                router.refresh();
              })
            }
          >
            <option value="owner">{messages.household.roleOwner}</option>
            <option value="caregiver">{messages.household.roleCaregiver}</option>
            <option value="viewer">{messages.household.roleViewer}</option>
          </select>
          <button
            type="button"
            disabled={pending}
            className="btn-secondary text-sm text-danger"
            onClick={() =>
              startTransition(async () => {
                await removeMemberAction(householdId, userId);
                router.refresh();
              })
            }
          >
            {messages.common.delete}
          </button>
        </div>
      )}
    </div>
  );
}
