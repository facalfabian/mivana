import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { ThemeToggle } from '@/components/theme-toggle';
import { messages } from '@/lib/i18n';

export default async function HomePage() {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) redirect('/uebersicht');

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 py-8">
      <header className="flex items-center justify-between">
        <span className="text-lg font-semibold text-primary">{messages.common.appName}</span>
        <ThemeToggle />
      </header>

      <section className="flex flex-1 flex-col justify-center gap-6 py-12">
        <h1 className="text-display text-content">
          Ein ruhiger Begleiter für die Mahlzeiten deines Babys.
        </h1>
        <p className="text-lg text-content-muted">
          Erfasse Mahlzeiten in Sekunden, plane Erinnerungen und behaltet gemeinsam den Überblick –
          ohne Druck und ohne Wertung.
        </p>
        <p className="text-sm text-content-muted">{messages.legal.medicalDisclaimer}</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/registrieren" className="btn-primary flex-1">
            Konto erstellen
          </Link>
          <Link href="/login" className="btn-secondary flex-1">
            Anmelden
          </Link>
        </div>
      </section>
    </main>
  );
}
