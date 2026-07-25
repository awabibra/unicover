const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl) {
  throw new Error('NEXT_PUBLIC_SUPABASE_URL is required.');
}

if (!supabasePublishableKey) {
  throw new Error(
    'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is required. ' +
      'NEXT_PUBLIC_SUPABASE_ANON_KEY is accepted temporarily for migration.',
  );
}

export const publicSupabaseConfig = {
  url: supabaseUrl,
  publishableKey: supabasePublishableKey,
} as const;
