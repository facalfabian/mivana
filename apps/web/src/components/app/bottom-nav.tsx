'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { messages } from '@/lib/i18n';

const mobileItems = [
  { href: '/uebersicht', label: messages.nav.overview },
  { href: '/wachstum', label: messages.nav.growth },
  { href: '/einstellungen', label: messages.nav.settings },
];

const desktopItems = [
  { href: '/uebersicht', label: messages.nav.overview },
  { href: '/wachstum', label: messages.nav.growth },
  { href: '/einstellungen/familie', label: messages.nav.family },
  { href: '/einstellungen', label: messages.nav.settings },
];

function NavLink({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={`flex min-h-14 flex-col items-center justify-center gap-1 py-2 text-xs md:min-h-0 md:flex-row md:justify-start md:rounded-md md:px-3 md:py-2 md:text-sm ${
        active
          ? 'font-semibold text-primary md:bg-primary/10'
          : 'text-content-muted hover:bg-content/5'
      }`}
    >
      {label}
    </Link>
  );
}

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Hauptnavigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-content-muted/15 bg-card/95 backdrop-blur md:hidden"
    >
      <div className="relative mx-auto max-w-xl">
        <Link
          href="/mahlzeit/neu"
          aria-label={messages.feeding.logMeal}
          className="absolute -top-5 left-1/2 z-10 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full bg-primary text-lg font-semibold text-white shadow-raised"
        >
          +
        </Link>
        <ul className="flex pt-2">
          {mobileItems.map((item) => (
            <li key={item.href} className="flex-1">
              <NavLink
                href={item.href}
                label={item.label}
                active={pathname.startsWith(item.href)}
              />
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

export function SideNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Hauptnavigation" className="hidden w-48 shrink-0 flex-col gap-1 md:flex">
      {desktopItems.map((item) => (
        <NavLink
          key={item.href}
          href={item.href}
          label={item.label}
          active={pathname.startsWith(item.href)}
        />
      ))}
    </nav>
  );
}
