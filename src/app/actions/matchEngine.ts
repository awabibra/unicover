'use server';

import { createClient } from '@supabase/supabase-js';
import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import type { OnboardingProfile } from '@/store/useOnboardingStore';

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function calculateMatches(profile: OnboardingProfile) {
  const regionMap: Record<string, string> = {
    'USA': 'North America',
    'Canada': 'North America',
    'UK': 'United Kingdom',
    'Switzerland': 'Europe',
    'Germany': 'Europe',
    'Austria': 'Europe',
    'Belgium': 'Europe',
    'Netherlands': 'Europe',
    'Italy': 'Europe',
    'France': 'Europe',
    'Spain': 'Europe',
    'Saudi Arabia': 'Middle East & Asia',
    'UAE': 'Middle East & Asia',
    'Qatar': 'Middle East & Asia',
    'Singapore': 'Middle East & Asia',
    'South Africa': 'Africa'
  };

  try {
    // 1. Query Supabase
    const { data: universities, error } = await supabase
      .from('universities')
      .select('*')
      .lte('annual_tuition_eur', profile.max_annual_tuition || 50000);

    if (error) {
      console.error('Supabase error:', error);
      return [];
    }

    if (!universities) return [];

    // 2. Filter by region in-memory
    const isAnywhere = profile.target_regions?.includes('Open to Anywhere');

    const filtered = universities.filter(uni => {
      if (isAnywhere) return true;
      const mappedRegion = regionMap[uni.country];
      return mappedRegion && profile.target_regions?.includes(mappedRegion);
    });
    
    // Take Top 5
    const top5 = filtered.slice(0, 5);

    // 3. AI Handoff
    if (!profile.dealbreakers || profile.dealbreakers.trim() === '') {
      return top5;
    }

    const aiPrompt = `
      Evaluate these universities against the user's dealbreaker. 
      Return an array containing ONLY the IDs of the universities that DO NOT violate the dealbreaker.
      
      Dealbreaker: "${profile.dealbreakers}"
      
      Universities:
      ${top5.map(u => `- ID: ${u.id}, Name: ${u.name}, City: ${u.city}, Ecosystem: ${u.ecosystem || 'N/A'}`).join('\n')}
    `;

    const { object } = await generateObject({
      model: google('gemini-3.5-flash'),
      schema: z.object({
        approved_ids: z.array(z.string()),
      }),
      prompt: aiPrompt,
    });

    const approvedIds = object.approved_ids;
    
    // Filter top 5 to include only approved IDs
    const finalMatches = top5.filter(u => approvedIds.includes(String(u.id)));

    return finalMatches;

  } catch (err) {
    console.error('Match engine error:', err);
    return [];
  }
}
