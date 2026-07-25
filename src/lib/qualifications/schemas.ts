import { z } from 'zod';

const nullableTrimmedText = z
  .string()
  .trim()
  .min(1)
  .nullable();

const nullableUuid = z.uuid().nullable();

const captureMethodSchema = z.enum([
  'manual',
  'registry_selection',
  'ai_extracted',
]);

const credentialSubjectSchema = z.object({
  id: z.uuid().optional(),
  secondary_subject_id: nullableUuid,
  raw_subject_name: z.string().trim().min(1).max(200),
  subject_level_id: nullableUuid,
  raw_level: nullableTrimmedText,
  grading_scale_id: nullableUuid,
  raw_grade: z.string().trim().min(1).max(100),
  numeric_grade: z.number().finite().nullable(),
  grade_band_id: nullableUuid,
}).superRefine((subject, context) => {
  if (subject.numeric_grade !== null && subject.grade_band_id !== null) {
    context.addIssue({
      code: 'custom',
      message: 'A subject grade cannot be both numeric and ordinal.',
      path: ['numeric_grade'],
    });
  }
});

export const secondaryCredentialDraftSchema = z.object({
  id: z.uuid().optional(),
  claimed_qualification_system_id: nullableUuid,
  diploma_country_code: z.string().regex(/^[A-Z]{2}$/),
  exact_credential_name: z.string().trim().min(1).max(250),
  awarding_body_id: nullableUuid,
  awarding_body_name_raw: nullableTrimmedText,
  awarding_body_unknown: z.boolean(),
  completion_status: z.enum(['completed', 'in_progress']),
  graduation_year: z.number().int().min(1950).max(2200),
  result_kind: z.enum(['final', 'predicted']),
  overall_grading_scale_id: nullableUuid,
  original_scale_name: z.string().trim().min(1).max(150),
  raw_result: z.string().trim().min(1).max(150),
  overall_numeric_value: z.number().finite().nullable(),
  overall_grade_band_id: nullableUuid,
  school_name: nullableTrimmedText,
  school_country_code: z.string().regex(/^[A-Z]{2}$/).nullable(),
  school_city: nullableTrimmedText,
  school_website_url: z.url().nullable(),
  capture_method: captureMethodSchema,
  applicant_confirmed_at: z.iso.datetime().nullable(),
  is_primary: z.boolean(),
  subjects: z.array(credentialSubjectSchema).max(30),
}).superRefine((credential, context) => {
  if (
    credential.awarding_body_id === null
    && credential.awarding_body_name_raw === null
    && !credential.awarding_body_unknown
  ) {
    context.addIssue({
      code: 'custom',
      message: 'Provide an awarding body or mark it as unknown.',
      path: ['awarding_body_name_raw'],
    });
  }

  if (
    credential.completion_status === 'completed'
    && credential.result_kind !== 'final'
  ) {
    context.addIssue({
      code: 'custom',
      message: 'Completed credentials require a final result.',
      path: ['result_kind'],
    });
  }

  if (
    credential.overall_numeric_value !== null
    && credential.overall_grade_band_id !== null
  ) {
    context.addIssue({
      code: 'custom',
      message: 'An overall result cannot be both numeric and ordinal.',
      path: ['overall_numeric_value'],
    });
  }

  if (
    credential.capture_method === 'ai_extracted'
    && credential.applicant_confirmed_at === null
  ) {
    context.addIssue({
      code: 'custom',
      message: 'AI-extracted fields require applicant confirmation.',
      path: ['applicant_confirmed_at'],
    });
  }
});

const assessmentScoreSchema = z.object({
  assessment_component_id: z.uuid(),
  grading_scale_id: z.uuid(),
  raw_score: z.string().trim().min(1).max(100),
  numeric_score: z.number().finite(),
});

export const assessmentAttemptDraftSchema = z.object({
  id: z.uuid().optional(),
  assessment_definition_id: nullableUuid,
  category: z.enum(['language', 'standardized']),
  raw_test_name: z.string().trim().min(1).max(200),
  attempt_status: z.enum(['completed', 'planned']),
  test_date: z.iso.date().nullable(),
  grading_scale_id: nullableUuid,
  raw_overall_score: nullableTrimmedText,
  overall_numeric_score: z.number().finite().nullable(),
  result_kind: z.enum(['final', 'predicted']),
  capture_method: captureMethodSchema,
  applicant_confirmed_at: z.iso.datetime().nullable(),
  scores: z.array(assessmentScoreSchema).max(20),
}).superRefine((attempt, context) => {
  if (
    attempt.attempt_status === 'planned'
    && (
      attempt.overall_numeric_score !== null
      || attempt.result_kind !== 'predicted'
    )
  ) {
    context.addIssue({
      code: 'custom',
      message: 'Planned tests cannot have a final score.',
      path: ['attempt_status'],
    });
  }

  if (
    attempt.capture_method === 'ai_extracted'
    && attempt.applicant_confirmed_at === null
  ) {
    context.addIssue({
      code: 'custom',
      message: 'AI-extracted fields require applicant confirmation.',
      path: ['applicant_confirmed_at'],
    });
  }
});
