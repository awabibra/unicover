'use server';

import { createClient } from '@supabase/supabase-js';
import { auth } from '@clerk/nextjs/server';
import type { OnboardingProfile } from '@/store/useOnboardingStore';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function syncProfile(profile: Partial<OnboardingProfile>) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return { success: false, error: 'Unauthorized' };
    }

    // Clean up the data by extracting fields that exist in the user_profiles table.
    // We omit fields like 'matched_universities' which aren't in the DB directly.
    const {
      degree_level,
      citizenship,
      residency,
      languages,
      will_learn_language,
      formal_english_cert,
      target_intake,
      age_bracket,
      curriculum,
      undergrad_region,
      undergrad_grade,
      academic_score,
      academic_grades,
      standardized_test,
      baseline_gpa,
      strongest_subjects,
      target_regions,
      max_annual_tuition,
      max_monthly_living,
      funding_need,
      primary_objective,
      extracurriculars,
      dealbreakers,
      core_discipline,
      has_university_credits
    } = profile;

    const payload = {
      id: userId,
      degree_level,
      citizenship,
      residency,
      languages,
      will_learn_language,
      formal_english_cert,
      target_intake,
      age_bracket,
      curriculum,
      undergrad_region,
      undergrad_grade,
      academic_score,
      academic_grades,
      standardized_test,
      baseline_gpa,
      strongest_subjects,
      target_regions,
      max_annual_tuition,
      max_monthly_living,
      funding_need,
      primary_objective,
      extracurriculars,
      dealbreakers,
      core_discipline,
      has_university_credits,
      updated_at: new Date().toISOString()
    };

    // Upsert into Supabase
    const { error } = await supabase
      .from('user_profiles')
      .upsert(payload, { onConflict: 'id' });

    if (error) {
      console.error('Supabase Sync Error:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Action Error:', error);
    return { success: false, error: 'Internal Server Error' };
  }
}
