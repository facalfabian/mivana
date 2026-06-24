'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { Database } from '@baby-food/database-types';

/** Browser-Client: nutzt ausschliesslich den öffentlichen anon-Key (RLS greift). */
export function createClient() {
  return createBrowserClient<Database, 'public', Database['public']>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
