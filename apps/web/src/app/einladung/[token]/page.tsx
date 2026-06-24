import { requireUser } from '@/server/auth';
import { AcceptInvite } from '@/components/family/accept-invite';

export default async function InvitationPage({ params }: { params: { token: string } }) {
  await requireUser();

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-8">
      <div className="card flex flex-col gap-4 p-6">
        <h1 className="text-2xl font-semibold">Einladung</h1>
        <p className="text-sm text-content-muted">
          Du wurdest eingeladen, einem Haushalt beizutreten. Möchtest du die Einladung annehmen?
        </p>
        <AcceptInvite token={params.token} />
      </div>
    </div>
  );
}
