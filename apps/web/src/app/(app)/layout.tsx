import { redirect } from 'next/navigation';
import Link from 'next/link';
import { requireUser } from '@/server/auth';
import { getActiveContext } from '@/server/active-context';
import { BottomNav, SideNav } from '@/components/app/bottom-nav';
import { BabySwitcher } from '@/components/app/baby-switcher';
import { ThemeToggle } from '@/components/theme-toggle';
import { messages } from '@/lib/i18n';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  const { babies, activeBaby } = await getActiveContext();

  // Ohne Baby/Haushalt zuerst ins Onboarding.
  if (!activeBaby) redirect('/onboarding');

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 pb-24 pt-4 md:flex-row md:gap-8 md:pb-8">
      <div className="md:w-48 md:shrink-0">
        <header className="flex items-center justify-between gap-3 md:flex-col md:items-start md:gap-6">
          <Link href="/uebersicht" className="text-lg font-semibold text-primary">
            {messages.common.appName}
          </Link>
          <div className="flex items-center gap-2">
            <BabySwitcher babies={babies} activeBabyId={activeBaby.id} />
          </div>
        </header>
        <div className="mt-6 hidden md:block">
          <SideNav />
        </div>
        <div className="mt-6 hidden md:block">
          <ThemeToggle />
        </div>
      </div>

      <main className="mt-4 flex-1 md:mt-0">{children}</main>

      <BottomNav />
    </div>
  );
}
