'use server';

import { createClient } from '@supabase/supabase-js';
import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import type { OnboardingProfile } from '@/store/useOnboardingStore';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function calculateMatches(profile: OnboardingProfile) {
  try {
    // 1. Query Supabase for Programs, Universities, and Scholarships
    // We start from programs since that's what the student actually applies to.
    let query = supabase
      .from('programs')
      .select(`
        *,
        universities (*),
        scholarships (*)
      `);

    if (profile.degree_level) {
      query = query.eq('degree_level', profile.degree_level);
    }

    const { data: programs, error } = await query;

    if (error) {
      console.error('Supabase error:', error);
      return [];
    }

    if (!programs) return [];

    // 2. Multi-tier In-Memory Filtering
    const filtered = programs.filter(program => {
      const uni = program.universities;
      if (!uni) return false;

      // Filter by discipline
      if (profile.core_discipline) {
        const matchesDiscipline = program.core_disciplines?.some((d: string) => d.includes(profile.core_discipline!));
        if (!matchesDiscipline) return false;
      }

      // Filter by Scholarships & Funding Need
      let validScholarships = program.scholarships || [];
      
      // Check citizenship eligibility
      if (profile.citizenship) {
        validScholarships = validScholarships.filter((s: any) => 
          s.eligible_citizenships.includes('ALL') || s.eligible_citizenships.includes(profile.citizenship)
        );
      }

      // Funding Logic
      const baseTuition = program.tuition_per_year;
      const hasFullFunding = validScholarships.some((s: any) => s.funding_type === 'Fully Funded');
      const hasZeroTuition = validScholarships.some((s: any) => s.funding_type === 'Zero Tuition') || baseTuition === 0;

      if (profile.funding_need === 'FULLY_FUNDED' && !hasFullFunding) return false;
      if (profile.funding_need === 'ZERO_TUITION' && !hasZeroTuition && !hasFullFunding) return false;
      
      if (profile.funding_need === 'STRICT') {
        const affordable = baseTuition <= (profile.max_annual_tuition || 10000);
        if (!affordable && !hasFullFunding && !hasZeroTuition) return false;
      }

      return true;
    });
    
    // Take Top 5 Matches Based on SQL/Financial Filtering
    const top5 = filtered.slice(0, 5);

    if (top5.length === 0) return [];

    // 3. AI Analytical Pass for Nuance (Dealbreakers, Extracurriculars, etc.)
    const aiPrompt = `
      You are an elite university admissions consultant. Evaluate these ${top5.length} programs against the user's nuanced profile.
      Return an array containing ONLY the IDs of the programs that are genuinely strong fits.
      Drop any program that clearly violates the user's dealbreakers.
      
      User Profile:
      - Dealbreakers: "${profile.dealbreakers || 'None'}"
      - Primary Objective: "${profile.primary_objective || 'N/A'}"
      - Extracurriculars: ${profile.extracurriculars?.join(', ') || 'None'}
      
      Programs:
      ${top5.map(p => `
        - ID: ${p.id}
        - University: ${p.universities.name} (${p.universities.country})
        - Program: ${p.title}
        - Scholarships: ${p.scholarships?.map((s: any) => s.name).join(', ') || 'None'}
      `).join('\n')}
    `;

    const { object } = await generateObject({
      model: google('gemini-3.5-flash'),
      schema: z.object({
        approved_ids: z.array(z.string()),
      }),
      prompt: aiPrompt,
    });

    const approvedIds = object.approved_ids;
    
    // Transform back into the University format the frontend expects (or expand frontend to handle programs directly later)
    // For now, we return the universities that own the approved programs to avoid breaking the existing UI
    const finalMatches = top5
      .filter(p => approvedIds.includes(String(p.id)))
      .map(p => p.universities)
      .filter((uni, index, self) => index === self.findIndex((t) => t.id === uni.id)); // Deduplicate

    return finalMatches;

  } catch (err) {
    console.error('Match engine error:', err);
    return [];
  }
}
