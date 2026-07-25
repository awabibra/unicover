'use server';

import { auth } from '@clerk/nextjs/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createServiceRoleSupabaseClient } from '@/lib/supabase/service';
import {
  assessmentAttemptDraftSchema,
  secondaryCredentialDraftSchema,
} from '@/lib/qualifications/schemas';
import type {
  ApplicantAssessmentAttemptInsert,
  ApplicantAssessmentScoreInsert,
  ApplicantCredentialSubjectInsert,
  ApplicantSecondaryCredentialInsert,
} from '@/types/database';
import type {
  AssessmentAttemptDraft,
  SecondaryCredentialDraft,
} from '@/types/qualifications';

type ActionResult<T = undefined> =
  | { success: true; data: T }
  | { success: false; error: string };

function normalizedAlias(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

async function requireUserId(): Promise<string> {
  const { userId } = await auth();
  if (!userId) {
    throw new Error('Unauthorized');
  }
  return userId;
}

async function ensureProfile(userId: string) {
  const supabase = createServerSupabaseClient();
  const { error } = await supabase.from('user_profiles').upsert(
    {
      id: userId,
      degree_level: "Bachelor's",
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  );
  if (error) throw error;
}

async function resolveCredentialMapping(
  credential: SecondaryCredentialDraft,
) {
  if (credential.capture_method === 'ai_extracted') {
    return {
      qualification_system_id: null,
      review_state: 'needs_review',
      confidence: 'low',
      mapping_method: 'ai_draft',
      source_alias_id: null,
      notes: 'AI-extracted fields require trusted human review.',
    } as const;
  }

  const supabase = createServerSupabaseClient();
  if (credential.claimed_qualification_system_id) {
    const { data: system, error } = await supabase
      .from('qualification_systems')
      .select('id, diploma_country_code, is_global, awarding_body_id')
      .eq('id', credential.claimed_qualification_system_id)
      .eq('is_active', true)
      .eq('verification_status', 'verified')
      .maybeSingle();
    if (error) throw error;

    const countryMatches =
      system?.is_global
      || system?.diploma_country_code === credential.diploma_country_code;
    const bodyMatches =
      !credential.awarding_body_id
      || system?.awarding_body_id === credential.awarding_body_id;

    if (system && countryMatches && bodyMatches) {
      return {
        qualification_system_id: system.id,
        review_state: 'verified',
        confidence: 'high',
        mapping_method: 'exact_registry_selection',
        source_alias_id: null,
        notes: 'Exact active registry selection validated server-side.',
      } as const;
    }
  }

  const alias = normalizedAlias(credential.exact_credential_name);
  const { data: aliases, error: aliasesError } = await supabase
    .from('qualification_aliases')
    .select('id, qualification_system_id, diploma_country_code')
    .eq('normalized_alias', alias);
  if (aliasesError) throw aliasesError;

  const applicableAliases = aliases.filter(
    (candidate) =>
      candidate.diploma_country_code === null
      || candidate.diploma_country_code === credential.diploma_country_code,
  );
  const qualificationIds = new Set(
    applicableAliases.map((candidate) => candidate.qualification_system_id),
  );

  if (qualificationIds.size === 1 && applicableAliases.length > 0) {
    return {
      qualification_system_id: applicableAliases[0].qualification_system_id,
      review_state: 'provisionally_mapped',
      confidence: 'medium',
      mapping_method: 'official_alias',
      source_alias_id: applicableAliases[0].id,
      notes: 'Unique official alias match; trusted review remains required.',
    } as const;
  }

  return {
    qualification_system_id: null,
    review_state: 'needs_review',
    confidence: 'unknown',
    mapping_method: 'unknown',
    source_alias_id: null,
    notes: 'No unique sourced qualification mapping was available.',
  } as const;
}

export async function saveSecondaryCredential(
  input: SecondaryCredentialDraft,
): Promise<ActionResult<{ id: string }>> {
  try {
    const userId = await requireUserId();
    const credential = secondaryCredentialDraftSchema.parse(input);
    await ensureProfile(userId);

    const supabase = createServerSupabaseClient();
    if (credential.is_primary) {
      const { error: primaryError } = await supabase
        .from('applicant_secondary_credentials')
        .update({ is_primary: false })
        .eq('user_id', userId)
        .eq('is_primary', true);
      if (primaryError) throw primaryError;
    }

    const payload: ApplicantSecondaryCredentialInsert = {
      user_id: userId,
      claimed_qualification_system_id:
        credential.claimed_qualification_system_id,
      diploma_country_code: credential.diploma_country_code,
      exact_credential_name: credential.exact_credential_name,
      awarding_body_id: credential.awarding_body_id,
      awarding_body_name_raw: credential.awarding_body_name_raw,
      awarding_body_unknown: credential.awarding_body_unknown,
      completion_status: credential.completion_status,
      graduation_year: credential.graduation_year,
      result_kind: credential.result_kind,
      overall_grading_scale_id: credential.overall_grading_scale_id,
      original_scale_name: credential.original_scale_name,
      raw_result: credential.raw_result,
      overall_numeric_value: credential.overall_numeric_value,
      overall_grade_band_id: credential.overall_grade_band_id,
      school_name: credential.school_name,
      school_country_code: credential.school_country_code,
      school_city: credential.school_city,
      school_website_url: credential.school_website_url,
      capture_method: credential.capture_method,
      applicant_confirmed_at: credential.applicant_confirmed_at,
      is_primary: credential.is_primary,
      updated_at: new Date().toISOString(),
    };

    const credentialQuery = credential.id
      ? supabase
        .from('applicant_secondary_credentials')
        .update(payload)
        .eq('id', credential.id)
        .eq('user_id', userId)
      : supabase
        .from('applicant_secondary_credentials')
        .insert(payload);
    const { data: savedCredential, error: credentialError } =
      await credentialQuery.select('id').single();
    if (credentialError) throw credentialError;

    const { error: deleteSubjectsError } = await supabase
      .from('applicant_credential_subjects')
      .delete()
      .eq('credential_id', savedCredential.id)
      .eq('user_id', userId);
    if (deleteSubjectsError) throw deleteSubjectsError;

    if (credential.subjects.length > 0) {
      const subjects: ApplicantCredentialSubjectInsert[] =
        credential.subjects.map((subject) => ({
          credential_id: savedCredential.id,
          user_id: userId,
          secondary_subject_id: subject.secondary_subject_id,
          raw_subject_name: subject.raw_subject_name,
          subject_level_id: subject.subject_level_id,
          raw_level: subject.raw_level,
          grading_scale_id: subject.grading_scale_id,
          raw_grade: subject.raw_grade,
          numeric_grade: subject.numeric_grade,
          grade_band_id: subject.grade_band_id,
          updated_at: new Date().toISOString(),
        }));
      const { error: subjectsError } = await supabase
        .from('applicant_credential_subjects')
        .insert(subjects);
      if (subjectsError) throw subjectsError;
    }

    const mapping = await resolveCredentialMapping(credential);
    const serviceSupabase = createServiceRoleSupabaseClient();
    const { error: mappingError } = await serviceSupabase
      .from('applicant_credential_mappings')
      .upsert({
        credential_id: savedCredential.id,
        user_id: userId,
        ...mapping,
        reviewed_at: new Date().toISOString(),
      }, { onConflict: 'credential_id' });
    if (mappingError) throw mappingError;

    return { success: true, data: { id: savedCredential.id } };
  } catch (error) {
    console.error('Credential save failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unable to save credential',
    };
  }
}

export async function deleteSecondaryCredential(
  credentialId: string,
): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const supabase = createServerSupabaseClient();
    const { error } = await supabase
      .from('applicant_secondary_credentials')
      .delete()
      .eq('id', credentialId)
      .eq('user_id', userId);
    if (error) throw error;
    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unable to delete credential',
    };
  }
}

export async function saveAssessmentAttempt(
  input: AssessmentAttemptDraft,
): Promise<ActionResult<{ id: string }>> {
  try {
    const userId = await requireUserId();
    const attempt = assessmentAttemptDraftSchema.parse(input);
    await ensureProfile(userId);
    const supabase = createServerSupabaseClient();

    if (attempt.assessment_definition_id) {
      const { data: definition, error: definitionError } = await supabase
        .from('assessment_definitions')
        .select('id, category')
        .eq('id', attempt.assessment_definition_id)
        .eq('verification_status', 'verified')
        .maybeSingle();
      if (definitionError) throw definitionError;
      if (!definition || definition.category !== attempt.category) {
        throw new Error('Assessment does not match the selected category.');
      }
    }

    const payload: ApplicantAssessmentAttemptInsert = {
      user_id: userId,
      assessment_definition_id: attempt.assessment_definition_id,
      category: attempt.category,
      raw_test_name: attempt.raw_test_name,
      attempt_status: attempt.attempt_status,
      test_date: attempt.test_date,
      grading_scale_id: attempt.grading_scale_id,
      raw_overall_score: attempt.raw_overall_score,
      overall_numeric_score: attempt.overall_numeric_score,
      result_kind: attempt.result_kind,
      capture_method: attempt.capture_method,
      applicant_confirmed_at: attempt.applicant_confirmed_at,
      updated_at: new Date().toISOString(),
    };
    const attemptQuery = attempt.id
      ? supabase
        .from('applicant_assessment_attempts')
        .update(payload)
        .eq('id', attempt.id)
        .eq('user_id', userId)
      : supabase.from('applicant_assessment_attempts').insert(payload);
    const { data: savedAttempt, error: attemptError } =
      await attemptQuery.select('id').single();
    if (attemptError) throw attemptError;

    const { error: deleteScoresError } = await supabase
      .from('applicant_assessment_scores')
      .delete()
      .eq('attempt_id', savedAttempt.id)
      .eq('user_id', userId);
    if (deleteScoresError) throw deleteScoresError;

    if (attempt.scores.length > 0) {
      const scores: ApplicantAssessmentScoreInsert[] =
        attempt.scores.map((score) => ({
          attempt_id: savedAttempt.id,
          user_id: userId,
          assessment_component_id: score.assessment_component_id,
          grading_scale_id: score.grading_scale_id,
          raw_score: score.raw_score,
          numeric_score: score.numeric_score,
        }));
      const { error: scoresError } = await supabase
        .from('applicant_assessment_scores')
        .insert(scores);
      if (scoresError) throw scoresError;
    }

    return { success: true, data: { id: savedAttempt.id } };
  } catch (error) {
    console.error('Assessment save failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unable to save assessment',
    };
  }
}

export async function deleteAssessmentAttempt(
  attemptId: string,
): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const supabase = createServerSupabaseClient();
    const { error } = await supabase
      .from('applicant_assessment_attempts')
      .delete()
      .eq('id', attemptId)
      .eq('user_id', userId);
    if (error) throw error;
    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unable to delete assessment',
    };
  }
}

export async function loadApplicantQualificationProfile(): Promise<
  ActionResult<{
    credentials: SecondaryCredentialDraft[];
    assessments: AssessmentAttemptDraft[];
  }>
> {
  try {
    const userId = await requireUserId();
    const supabase = createServerSupabaseClient();
    const [
      { data: credentialRows, error: credentialsError },
      { data: subjectRows, error: subjectsError },
      { data: attemptRows, error: attemptsError },
      { data: scoreRows, error: scoresError },
    ] = await Promise.all([
      supabase
        .from('applicant_secondary_credentials')
        .select('*')
        .eq('user_id', userId)
        .order('is_primary', { ascending: false })
        .order('created_at', { ascending: true }),
      supabase
        .from('applicant_credential_subjects')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true }),
      supabase
        .from('applicant_assessment_attempts')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true }),
      supabase
        .from('applicant_assessment_scores')
        .select('*')
        .eq('user_id', userId),
    ]);
    if (credentialsError) throw credentialsError;
    if (subjectsError) throw subjectsError;
    if (attemptsError) throw attemptsError;
    if (scoresError) throw scoresError;

    return {
      success: true,
      data: {
        credentials: credentialRows.map((credential) => ({
          id: credential.id,
          claimed_qualification_system_id:
            credential.claimed_qualification_system_id,
          diploma_country_code: credential.diploma_country_code,
          exact_credential_name: credential.exact_credential_name,
          awarding_body_id: credential.awarding_body_id,
          awarding_body_name_raw: credential.awarding_body_name_raw,
          awarding_body_unknown: credential.awarding_body_unknown,
          completion_status:
            credential.completion_status as
              SecondaryCredentialDraft['completion_status'],
          graduation_year: credential.graduation_year,
          result_kind:
            credential.result_kind as SecondaryCredentialDraft['result_kind'],
          overall_grading_scale_id: credential.overall_grading_scale_id,
          original_scale_name: credential.original_scale_name,
          raw_result: credential.raw_result,
          overall_numeric_value: credential.overall_numeric_value,
          overall_grade_band_id: credential.overall_grade_band_id,
          school_name: credential.school_name,
          school_country_code: credential.school_country_code,
          school_city: credential.school_city,
          school_website_url: credential.school_website_url,
          capture_method:
            credential.capture_method as
              SecondaryCredentialDraft['capture_method'],
          applicant_confirmed_at: credential.applicant_confirmed_at,
          is_primary: credential.is_primary,
          subjects: subjectRows
            .filter((subject) => subject.credential_id === credential.id)
            .map((subject) => ({
              id: subject.id,
              secondary_subject_id: subject.secondary_subject_id,
              raw_subject_name: subject.raw_subject_name,
              subject_level_id: subject.subject_level_id,
              raw_level: subject.raw_level,
              grading_scale_id: subject.grading_scale_id,
              raw_grade: subject.raw_grade,
              numeric_grade: subject.numeric_grade,
              grade_band_id: subject.grade_band_id,
            })),
        })),
        assessments: attemptRows.map((attempt) => ({
          id: attempt.id,
          assessment_definition_id: attempt.assessment_definition_id,
          category:
            attempt.category as AssessmentAttemptDraft['category'],
          raw_test_name: attempt.raw_test_name,
          attempt_status:
            attempt.attempt_status as AssessmentAttemptDraft['attempt_status'],
          test_date: attempt.test_date,
          grading_scale_id: attempt.grading_scale_id,
          raw_overall_score: attempt.raw_overall_score,
          overall_numeric_score: attempt.overall_numeric_score,
          result_kind:
            attempt.result_kind as AssessmentAttemptDraft['result_kind'],
          capture_method:
            attempt.capture_method as
              AssessmentAttemptDraft['capture_method'],
          applicant_confirmed_at: attempt.applicant_confirmed_at,
          scores: scoreRows
            .filter((score) => score.attempt_id === attempt.id)
            .map((score) => ({
              assessment_component_id: score.assessment_component_id,
              grading_scale_id: score.grading_scale_id,
              raw_score: score.raw_score,
              numeric_score: score.numeric_score,
            })),
        })),
      },
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Unable to load applicant qualifications',
    };
  }
}
