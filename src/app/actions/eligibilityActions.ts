'use server';

import { auth } from '@clerk/nextjs/server';
import { z } from 'zod';
import {
  evaluateProgramEligibility,
  type EvaluatorAssessment,
  type EvaluatorCredential,
  type EvaluatorRoute,
  type NativeScale,
} from '@/lib/qualifications/evaluator';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { ProgramEligibilityEvaluation } from '@/types/qualifications';

type EvaluationResult =
  | { success: true; data: ProgramEligibilityEvaluation }
  | { success: false; error: string };

const programIdSchema = z.uuid();

export async function evaluateApplicantForProgram(
  programIdInput: string,
): Promise<EvaluationResult> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { success: false, error: 'Unauthorized' };
    }

    const programId = programIdSchema.parse(programIdInput);
    const supabase = createServerSupabaseClient();
    const [
      { data: program, error: programError },
      { data: profile, error: profileError },
      { data: credentialRows, error: credentialsError },
      { data: mappingRows, error: mappingsError },
      { data: subjectRows, error: subjectsError },
      { data: attemptRows, error: attemptsError },
      { data: scoreRows, error: scoresError },
    ] = await Promise.all([
      supabase
        .from('programs')
        .select('id')
        .eq('id', programId)
        .eq('degree_level', "Bachelor's")
        .eq('catalog_status', 'verified_matchable')
        .maybeSingle(),
      supabase
        .from('user_profiles')
        .select('residency_country_code')
        .eq('id', userId)
        .maybeSingle(),
      supabase
        .from('applicant_secondary_credentials')
        .select('*')
        .eq('user_id', userId),
      supabase
        .from('applicant_credential_mappings')
        .select('*')
        .eq('user_id', userId),
      supabase
        .from('applicant_credential_subjects')
        .select('*')
        .eq('user_id', userId),
      supabase
        .from('applicant_assessment_attempts')
        .select('*')
        .eq('user_id', userId),
      supabase
        .from('applicant_assessment_scores')
        .select('*')
        .eq('user_id', userId),
    ]);

    if (programError) throw programError;
    if (profileError) throw profileError;
    if (credentialsError) throw credentialsError;
    if (mappingsError) throw mappingsError;
    if (subjectsError) throw subjectsError;
    if (attemptsError) throw attemptsError;
    if (scoresError) throw scoresError;
    if (!program) {
      return {
        success: false,
        error: 'This program is not available for structured evaluation.',
      };
    }

    const { data: routeRows, error: routesError } = await supabase
      .from('program_requirement_sets')
      .select('*')
      .eq('program_id', programId)
      .eq('is_active', true);
    if (routesError) throw routesError;

    const routeIds = routeRows.map((route) => route.id);
    const [
      { data: residencyRows, error: residenciesError },
      { data: academicRows, error: academicError },
      { data: subjectGroupRows, error: subjectGroupsError },
      { data: assessmentGroupRows, error: assessmentGroupsError },
    ] = routeIds.length === 0
      ? [
        { data: [], error: null },
        { data: [], error: null },
        { data: [], error: null },
        { data: [], error: null },
      ]
      : await Promise.all([
        supabase
          .from('program_requirement_residencies')
          .select('*')
          .in('requirement_set_id', routeIds),
        supabase
          .from('program_academic_requirements')
          .select('*')
          .in('requirement_set_id', routeIds),
        supabase
          .from('program_subject_requirement_groups')
          .select('*')
          .in('requirement_set_id', routeIds),
        supabase
          .from('program_assessment_requirement_groups')
          .select('*')
          .in('requirement_set_id', routeIds),
      ]);
    if (residenciesError) throw residenciesError;
    if (academicError) throw academicError;
    if (subjectGroupsError) throw subjectGroupsError;
    if (assessmentGroupsError) throw assessmentGroupsError;

    const academicIds = academicRows.map((row) => row.id);
    const subjectGroupIds = subjectGroupRows.map((row) => row.id);
    const assessmentGroupIds = assessmentGroupRows.map((row) => row.id);
    const [
      { data: gradeProfileRows, error: gradeProfilesError },
      { data: subjectRequirementRows, error: subjectRequirementsError },
      { data: assessmentRequirementRows, error: assessmentRequirementsError },
    ] = await Promise.all([
      academicIds.length === 0
        ? Promise.resolve({ data: [], error: null })
        : supabase
          .from('program_grade_profile_requirements')
          .select('*')
          .in('academic_requirement_id', academicIds),
      subjectGroupIds.length === 0
        ? Promise.resolve({ data: [], error: null })
        : supabase
          .from('program_subject_requirements')
          .select('*')
          .in('group_id', subjectGroupIds),
      assessmentGroupIds.length === 0
        ? Promise.resolve({ data: [], error: null })
        : supabase
          .from('program_assessment_requirements')
          .select('*')
          .in('group_id', assessmentGroupIds),
    ]);
    if (gradeProfilesError) throw gradeProfilesError;
    if (subjectRequirementsError) throw subjectRequirementsError;
    if (assessmentRequirementsError) throw assessmentRequirementsError;

    const assessmentRequirementIds = assessmentRequirementRows.map(
      (row) => row.id,
    );
    const [
      { data: componentRequirementRows, error: componentRequirementsError },
      { data: qualificationScaleRows, error: qualificationScalesError },
      { data: qualificationBandRows, error: qualificationBandsError },
      { data: assessmentScaleRows, error: assessmentScalesError },
    ] = await Promise.all([
      assessmentRequirementIds.length === 0
        ? Promise.resolve({ data: [], error: null })
        : supabase
          .from('program_assessment_component_requirements')
          .select('*')
          .in('assessment_requirement_id', assessmentRequirementIds),
      supabase
        .from('qualification_grading_scales')
        .select('*')
        .eq('verification_status', 'verified'),
      supabase.from('qualification_grade_bands').select('*'),
      supabase.from('assessment_scales').select('*'),
    ]);
    if (componentRequirementsError) throw componentRequirementsError;
    if (qualificationScalesError) throw qualificationScalesError;
    if (qualificationBandsError) throw qualificationBandsError;
    if (assessmentScalesError) throw assessmentScalesError;

    const scales: NativeScale[] = [
      ...qualificationScaleRows.map((scale) => ({
        id: scale.id,
        direction: scale.direction as NativeScale['direction'],
        passing_numeric: scale.passing_numeric,
        bands: qualificationBandRows
          .filter((band) => band.grading_scale_id === scale.id)
          .map((band) => ({
            id: band.id,
            sort_rank: band.sort_rank,
            is_passing: band.is_passing,
          })),
      })),
      ...assessmentScaleRows.map((scale) => ({
        id: scale.id,
        direction: scale.direction as NativeScale['direction'],
        passing_numeric: null,
        bands: [],
      })),
    ];

    const mappingsByCredential = new Map(
      mappingRows.map((mapping) => [mapping.credential_id, mapping]),
    );
    const credentials: EvaluatorCredential[] = credentialRows.map(
      (credential) => {
        const mapping = mappingsByCredential.get(credential.id);
        return {
          id: credential.id,
          qualification_system_id:
            mapping?.qualification_system_id ?? null,
          review_state:
            (mapping?.review_state ?? 'needs_review') as
              EvaluatorCredential['review_state'],
          completion_status:
            credential.completion_status as
              EvaluatorCredential['completion_status'],
          result_kind:
            credential.result_kind as EvaluatorCredential['result_kind'],
          overall: {
            scale_id: credential.overall_grading_scale_id,
            numeric: credential.overall_numeric_value,
            band_id: credential.overall_grade_band_id,
            raw: credential.raw_result,
          },
          subjects: subjectRows
            .filter((subject) => subject.credential_id === credential.id)
            .map((subject) => ({
              id: subject.id,
              secondary_subject_id: subject.secondary_subject_id,
              subject_level_id: subject.subject_level_id,
              value: {
                scale_id: subject.grading_scale_id,
                numeric: subject.numeric_grade,
                band_id: subject.grade_band_id,
                raw: subject.raw_grade,
              },
            })),
        };
      },
    );

    const assessments: EvaluatorAssessment[] = attemptRows.map((attempt) => ({
      id: attempt.id,
      assessment_definition_id: attempt.assessment_definition_id,
      category: attempt.category as EvaluatorAssessment['category'],
      result_kind: attempt.result_kind as EvaluatorAssessment['result_kind'],
      overall: {
        scale_id: attempt.grading_scale_id,
        numeric: attempt.overall_numeric_score,
        band_id: null,
        raw: attempt.raw_overall_score ?? '',
      },
      components: scoreRows
        .filter((score) => score.attempt_id === attempt.id)
        .map((score) => ({
          assessment_component_id: score.assessment_component_id,
          value: {
            scale_id: score.grading_scale_id,
            numeric: score.numeric_score,
            band_id: null,
            raw: score.raw_score,
          },
        })),
    }));

    const routes: EvaluatorRoute[] = routeRows.map((route) => ({
      id: route.id,
      qualification_system_id: route.qualification_system_id,
      minimum_age: route.minimum_age,
      maximum_age: route.maximum_age,
      residency_scope:
        route.residency_scope as EvaluatorRoute['residency_scope'],
      residency_rules: residencyRows
        .filter((row) => row.requirement_set_id === route.id)
        .map((row) => ({
          country_code: row.country_code,
          eligibility: row.eligibility as 'eligible' | 'ineligible',
        })),
      academic_requirements: academicRows
        .filter((row) => row.requirement_set_id === route.id)
        .map((row): EvaluatorRoute['academic_requirements'][number] => {
          if (row.requirement_kind === 'credential_awarded') {
            return {
              id: row.id,
              kind: 'credential_awarded',
              scale_id: null,
              comparator: 'pass',
              threshold_numeric: null,
              threshold_band_id: null,
            };
          }
          if (row.requirement_kind === 'grade_profile') {
            return {
              id: row.id,
              kind: 'grade_profile',
              scale_id: row.grading_scale_id!,
              comparator: 'meets_or_better',
              threshold_numeric: null,
              threshold_band_id: null,
              required_bands: gradeProfileRows
                .filter(
                  (profile) => profile.academic_requirement_id === row.id,
                )
                .map((profile) => ({
                  id: profile.id,
                  position: profile.position,
                  minimum_band_id: profile.minimum_grade_band_id,
                })),
            };
          }
          return {
            id: row.id,
            kind: 'overall_result',
            scale_id: row.grading_scale_id,
            comparator:
              row.comparator as
                | 'meets_or_better'
                | 'strictly_better'
                | 'equal'
                | 'pass',
            threshold_numeric: row.threshold_numeric,
            threshold_band_id: row.threshold_grade_band_id,
          };
        }),
      subject_groups: subjectGroupRows
        .filter((group) => group.requirement_set_id === route.id)
        .map((group) => ({
          id: group.id,
          operator: group.operator as 'all' | 'any' | 'at_least',
          minimum_satisfied: group.minimum_satisfied,
          requirements: subjectRequirementRows
            .filter((row) => row.group_id === group.id)
            .map((row) => ({
              id: row.id,
              secondary_subject_id: row.secondary_subject_id,
              subject_level_id: row.subject_level_id,
              scale_id: row.grading_scale_id,
              comparator:
                row.comparator as
                  | 'meets_or_better'
                  | 'strictly_better'
                  | 'equal'
                  | 'pass',
              threshold_numeric: row.threshold_numeric,
              threshold_band_id: row.threshold_grade_band_id,
            })),
        })),
      assessment_groups: assessmentGroupRows
        .filter((group) => group.requirement_set_id === route.id)
        .map((group) => ({
          id: group.id,
          category: group.category as 'language' | 'standardized',
          operator: group.operator as 'all' | 'any' | 'at_least',
          minimum_satisfied: group.minimum_satisfied,
          requirements: assessmentRequirementRows
            .filter((row) => row.group_id === group.id)
            .map((row) => ({
              id: row.id,
              assessment_definition_id: row.assessment_definition_id,
              overall: {
                scale_id: row.grading_scale_id,
                comparator:
                  row.comparator as
                    | 'meets_or_better'
                    | 'strictly_better'
                    | 'equal',
                threshold_numeric: row.threshold_numeric,
                threshold_band_id: null,
              },
              components: componentRequirementRows
                .filter(
                  (component) =>
                    component.assessment_requirement_id === row.id,
                )
                .map((component) => ({
                  id: component.id,
                  assessment_component_id:
                    component.assessment_component_id,
                  threshold: {
                    scale_id: component.grading_scale_id,
                    comparator:
                      component.comparator as
                        | 'meets_or_better'
                        | 'strictly_better'
                        | 'equal',
                    threshold_numeric: component.threshold_numeric,
                    threshold_band_id: null,
                  },
                })),
            })),
        })),
    }));

    return {
      success: true,
      data: evaluateProgramEligibility({
        program_id: programId,
        applicant_age: null,
        residency_country_code: profile?.residency_country_code ?? null,
        credentials,
        assessments,
        routes,
        scales,
      }),
    };
  } catch (error) {
    console.error('Program eligibility evaluation failed:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Unable to evaluate this program.',
    };
  }
}
