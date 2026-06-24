import Link from 'next/link';
import { getOptionalUser } from '@/server/auth';
import { SignOutButton } from '@/components/app/sign-out-button';
import { messages } from '@/lib/i18n';

const links = [
  { href: '/einstellungen/babys', label: 'Babys verwalten', desc: 'Hinzufügen, bearbeiten, archivieren' },
  { href: '/einstellungen/zeitplan', label: 'Planung & Erinnerungen', desc: 'Intervall, feste Zeiten, manuell' },
  { href: '/einstellungen/benachrichtigungen', label: 'Benachrichtigungen', desc: 'Push, Quiet Hours' },
  { href: '/einstellungen/familie', label: messages.household.members, desc: 'Einladen, Rollen, entfernen' },
  { href: '/einstellungen/abo', label: 'Abonnement', desc: 'Plan und Zahlungen verwalten' },
  { href: '/einstellungen/konto', label: 'Konto & Datenschutz', desc: 'Export, Löschen, Hinweise' },
];

export default async function SettingsPage() {
  const user = await getOptionalUser();

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-semibold">{messages.nav.settings}</h1>

      {user && (
        <div className="card p-5">
          <p className="text-sm text-content-muted">Angemeldet als</p>
          <p className="text-base font-medium text-content">{user.email}</p>
        </div>
      )}

      <ul className="flex flex-col gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="card flex flex-col p-4 hover:bg-content/5">
              <span className="text-base font-medium text-content">{link.label}</span>
              <span className="text-sm text-content-muted">{link.desc}</span>
            </Link>
          </li>
        ))}
      </ul>

      <SignOutButton />

      <p className="px-1 text-xs text-content-muted">{messages.legal.medicalDisclaimer}</p>
    </div>
  );
}
