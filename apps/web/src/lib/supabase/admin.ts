import 'server-only';

import { createClient } from '@supabase/supabase-js';
import type { Database } from '@baby-food/database-types';

/**
 * Admin-Client mit Service-Role-Key. NUR in sicheren Serverkontexten
 * (Webhooks, Cron). NIEMALS in den Browser importieren.
 */
export function createAdminClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY ist nicht gesetzt.');
  }
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
