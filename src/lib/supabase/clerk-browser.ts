import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.generated';
import { publicSupabaseConfig } from './config';

export type ClerkAccessToken = () => Promise<string | null>;

export function createClerkBrowserSupabaseClient(
  accessToken: ClerkAccessToken,
): SupabaseClient<Database> {
  return createClient<Database>(
    publicSupabaseConfig.url,
    publicSupabaseConfig.publishableKey,
    { accessToken },
  );
}
