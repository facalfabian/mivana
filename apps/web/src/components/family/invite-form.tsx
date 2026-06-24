'use client';

import { useFormState } from 'react-dom';
import { inviteMemberAction, type InviteResult } from '@/server/member-actions';
import { SubmitButton } from '@/components/forms/submit-button';
import { FormAlert } from '@/components/forms/form-alert';
import { messages } from '@/lib/i18n';

const initialState: InviteResult = { ok: false };

export function InviteForm({ householdId }: { householdId: string }) {
  const [state, formAction] = useFormState(inviteMemberAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="householdId" value={householdId} />
      <FormAlert message={state.error} />
      {state.ok && state.inviteUrl && (
        <div className="rounded-md border border-primary/30 bg-primary/10 p-3 text-sm">
          <p className="text-content">Einladung erstellt. Teile diesen Link:</p>
          <code className="mt-1 block break-all text-xs text-content-muted">{state.inviteUrl}</code>
        </div>
      )}

      <div>
        <label className="label" htmlFor="email">
          {messages.auth.email}
        </label>
        <input id="email" name="email" type="email" required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="role">
          Rolle
        </label>
        <select id="role" name="role" defaultValue="caregiver" className="input">
          <option value="caregiver">{messages.household.roleCaregiver}</option>
          <option value="viewer">{messages.household.roleViewer}</option>
        </select>
      </div>
      <SubmitButton>{messages.household.invite}</SubmitButton>
    </form>
  );
}
