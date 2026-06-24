import Link from 'next/link';
import { ThemeToggle } from '@/components/theme-toggle';
import { messages } from '@/lib/i18n';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-8">
      <header className="flex items-center justify-between">
        <Link href="/" className="text-lg font-semibold text-primary">
          {messages.common.appName}
        </Link>
        <ThemeToggle />
      </header>
      <main className="flex flex-1 flex-col justify-center py-10">
        <div className="card p-6">{children}</div>
      </main>
    </div>
  );
}
