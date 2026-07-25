'use client';

import { useSession } from '@clerk/nextjs';
import { useMemo } from 'react';
import { createClerkBrowserSupabaseClient } from '@/lib/supabase/clerk-browser';

export function useSupabase() {
  const { isLoaded, session } = useSession();

  const supabase = useMemo(
    () =>
      createClerkBrowserSupabaseClient(
        async () => session?.getToken() ?? null,
      ),
    [session],
  );

  return { supabase, isLoading: !isLoaded };
}
