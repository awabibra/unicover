import 'server-only';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.generated';
import { publicSupabaseConfig } from './config';

export function createPublicServerSupabaseClient(): SupabaseClient<Database> {
  return createClient<Database>(
    publicSupabaseConfig.url,
    publicSupabaseConfig.publishableKey,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
}
