import { useAuth } from '@clerk/nextjs';
import { useMemo, useState, useEffect } from 'react';
import { createSupabaseClient } from '../lib/supabase';

// The Clerk JWT template must be named exactly 'supabase' in the Clerk dashboard.
// If the template name differs, getToken will return null silently.

export function useSupabase() {
  const { getToken } = useAuth();
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadToken() {
      try {
        const jwt = await getToken({ template: 'supabase' });
        setToken(jwt || null);
      } catch (error) {
        console.error('Error fetching Supabase token from Clerk:', error);
        setToken(null);
      } finally {
        setIsLoading(false);
      }
    }
    loadToken();
  }, [getToken]);

  const supabase = useMemo(() => {
    if (!token) return null;
    return createSupabaseClient(token);
  }, [token]);

  return { supabase, isLoading };
}
