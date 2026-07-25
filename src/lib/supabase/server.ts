import 'server-only';

import { auth } from '@clerk/nextjs/server';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.generated';
import { publicSupabaseConfig } from './config';

export function createServerSupabaseClient(): SupabaseClient<Database> {
  return createClient<Database>(
    publicSupabaseConfig.url,
    publicSupabaseConfig.publishableKey,
    {
      async accessToken() {
        return (await auth()).getToken();
      },
    },
  );
}
