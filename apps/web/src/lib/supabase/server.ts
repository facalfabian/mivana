import 'server-only';

import { cookies } from 'next/headers';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@baby-food/database-types';

type CookieToSet = { name: string; value: string; options?: CookieOptions };

/**
 * Server-Client mit der User-Session (Cookies). RLS bleibt aktiv.
 * Für Server Components / Server Actions / Route Handler.
 */
export function createServerSupabaseClient(): SupabaseClient<Database> {
  const cookieStore = cookies();

  const client = createServerClient<Database, 'public', Database['public']>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // In Server Components ist set() nicht erlaubt – die Middleware
            // erneuert die Session. Hier bewusst ignorieren.
          }
        },
      },
    },
  );

  // Upstream-Typ-Workaround: @supabase/ssr verliert in dieser Version die
  // Schema-Generik (kaputter Typ-Import), daher explizit auf den korrekt
  // typisierten Client casten.
  return client as unknown as SupabaseClient<Database>;
}
