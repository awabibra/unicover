import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.generated';
import { publicSupabaseConfig } from './config';

let browserClient: SupabaseClient<Database> | undefined;

export function getBrowserSupabaseClient(): SupabaseClient<Database> {
  browserClient ??= createClient<Database>(
    publicSupabaseConfig.url,
    publicSupabaseConfig.publishableKey,
  );

  return browserClient;
}
