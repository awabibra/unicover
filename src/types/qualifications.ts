export type CredentialReviewState =
  | 'verified'
  | 'provisionally_mapped'
  | 'needs_review'
  | 'unsupported';

export type MappingConfidence = 'high' | 'medium' | 'low' | 'unknown';

export type EvaluationStatus =
  | 'meets'
  | 'provisionally_meets'
  | 'does_not_meet'
  | 'needs_review'
  | 'insufficient_data';

export type EvaluationDomain =
  | 'overall'
  | 'grade_profile'
  | 'subject'
  | 'language'
  | 'standardized_test'
  | 'age'
  | 'residency';

export type CredentialCaptureMethod =
  | 'manual'
  | 'registry_selection'
  | 'ai_extracted';

export type QualificationRegistryOption = {
  id: string;
  code: string;
  name: string;
  diploma_country_code: string | null;
  is_global: boolean;
  awarding_body: {
    id: string;
    name: string;
  };
  subject_levels: Array<{
    id: string;
    code: string;
    name: string;
    sort_rank: number | null;
  }>;
  scales: Array<{
    id: string;
    code: string;
    name: string;
    applies_to: 'overall' | 'subject' | 'both';
    value_type: 'numeric' | 'ordinal' | 'pass_fail';
    direction:
      | 'higher_is_better'
      | 'lower_is_better'
      | 'ordered_labels'
      | 'pass_fail';
    numeric_min: number | null;
    numeric_max: number | null;
    bands: Array<{
      id: string;
      code: string;
      label: string;
      sort_rank: number;
    }>;
  }>;
};

export type CredentialSubjectDraft = {
  id?: string;
  secondary_subject_id: string | null;
  raw_subject_name: string;
  subject_level_id: string | null;
  raw_level: string | null;
  grading_scale_id: string | null;
  raw_grade: string;
  numeric_grade: number | null;
  grade_band_id: string | null;
};

export type SecondaryCredentialDraft = {
  id?: string;
  claimed_qualification_system_id: string | null;
  diploma_country_code: string;
  exact_credential_name: string;
  awarding_body_id: string | null;
  awarding_body_name_raw: string | null;
  awarding_body_unknown: boolean;
  completion_status: 'completed' | 'in_progress';
  graduation_year: number;
  result_kind: 'final' | 'predicted';
  overall_grading_scale_id: string | null;
  original_scale_name: string;
  raw_result: string;
  overall_numeric_value: number | null;
  overall_grade_band_id: string | null;
  school_name: string | null;
  school_country_code: string | null;
  school_city: string | null;
  school_website_url: string | null;
  capture_method: CredentialCaptureMethod;
  applicant_confirmed_at: string | null;
  is_primary: boolean;
  subjects: CredentialSubjectDraft[];
};

export type AssessmentScoreDraft = {
  assessment_component_id: string;
  grading_scale_id: string;
  raw_score: string;
  numeric_score: number;
};

export type AssessmentAttemptDraft = {
  id?: string;
  assessment_definition_id: string | null;
  category: 'language' | 'standardized';
  raw_test_name: string;
  attempt_status: 'completed' | 'planned';
  test_date: string | null;
  grading_scale_id: string | null;
  raw_overall_score: string | null;
  overall_numeric_score: number | null;
  result_kind: 'final' | 'predicted';
  capture_method: CredentialCaptureMethod;
  applicant_confirmed_at: string | null;
  scores: AssessmentScoreDraft[];
};

export type CredentialExtractionDraft = {
  origin: 'ai_extracted';
  raw_text: string;
  proposed_credential: Omit<
    SecondaryCredentialDraft,
    'capture_method' | 'applicant_confirmed_at'
  > & {
    capture_method: 'ai_extracted';
    applicant_confirmed_at: null;
  };
  applicant_confirmed_at: null;
  review_state: 'needs_review';
};

export type RuleEvaluation = {
  rule_id: string;
  domain: EvaluationDomain;
  status: EvaluationStatus;
  reason_code: string;
  applicant_evidence_ids: string[];
};

export type RouteEvaluation = {
  requirement_set_id: string;
  credential_id: string | null;
  status: EvaluationStatus;
  basis: 'final' | 'predicted' | 'unresolved';
  rules: RuleEvaluation[];
};

export type ProgramEligibilityEvaluation = {
  program_id: string;
  status: EvaluationStatus;
  selected_requirement_set_id: string | null;
  evaluated_at: string;
  routes: RouteEvaluation[];
};
