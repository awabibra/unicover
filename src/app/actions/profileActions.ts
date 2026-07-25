'use server';

import { auth } from '@clerk/nextjs/server';
import type { OnboardingProfile } from '@/store/useOnboardingStore';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { sanitizeDestinationRegions } from '@/lib/destinations';
import { toJson, type UserProfileInsert } from '@/types/database';

const fundingNeedLabels = {
  FULLY_FUNDED: 'Fully Funded',
  ZERO_TUITION: 'Zero Tuition',
  STRICT: 'Strict Budget',
  MODERATE: 'Moderate Budget',
} as const;

function normalizeCountryCode(
  value: string | null | undefined,
): string | null | undefined {
  if (value === null || value === undefined) {
    return value;
  }

  const normalized = value.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalized)) {
    throw new Error('Invalid ISO alpha-2 country code');
  }

  return normalized;
}

export async function syncProfile(profile: Partial<OnboardingProfile>) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return { success: false, error: 'Unauthorized' };
    }

    const payload: UserProfileInsert = {
      id: userId,
      degree_level: "Bachelor's",
      citizenship_country_code: normalizeCountryCode(
        profile.citizenship_country_code,
      ),
      residency_country_code: normalizeCountryCode(
        profile.residency_country_code,
      ),
      diploma_country_code: normalizeCountryCode(
        profile.diploma_country_code,
      ),
      languages: toJson(profile.languages ?? []),
      will_learn_language: profile.will_learn_language,
      formal_english_cert:
        profile.formal_english_cert === undefined
          ? undefined
          : toJson(profile.formal_english_cert),
      target_intake: profile.target_intake,
      age_bracket: profile.age_bracket,
      curriculum: profile.curriculum,
      academic_score: profile.academic_score,
      academic_grades: profile.academic_grades,
      standardized_test:
        profile.standardized_test === undefined
          ? undefined
          : toJson(profile.standardized_test),
      baseline_gpa: profile.baseline_gpa,
      strongest_subjects: profile.strongest_subjects,
      target_regions:
        profile.target_regions === undefined
          ? undefined
          : sanitizeDestinationRegions(profile.target_regions),
      max_annual_tuition: profile.max_annual_tuition,
      max_monthly_living: profile.max_monthly_living,
      funding_need: profile.funding_need
        ? fundingNeedLabels[profile.funding_need]
        : profile.funding_need,
      primary_objective: profile.primary_objective,
      extracurriculars: profile.extracurriculars,
      dealbreakers: profile.dealbreakers,
      core_discipline: profile.core_discipline,
      has_university_credits: profile.has_university_credits,
      updated_at: new Date().toISOString(),
    };

    const supabase = createServerSupabaseClient();
    const { error } = await supabase
      .from('user_profiles')
      .upsert(payload, { onConflict: 'id' });

    if (error) {
      console.error('Supabase Sync Error:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Profile action error:', error);
    return { success: false, error: 'Internal Server Error' };
  }
}
