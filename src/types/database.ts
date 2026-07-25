import type {
  Json,
  Tables,
  TablesInsert,
  TablesUpdate,
} from './database.generated';

export type { Database, Json } from './database.generated';

export type CountryTaxonomyRow = Tables<'country_taxonomy'>;

export type UniversityRow = Tables<'universities'>;
export type UniversityInsert = TablesInsert<'universities'>;
export type UniversityUpdate = TablesUpdate<'universities'>;

export type ProgramRow = Tables<'programs'>;
export type ProgramInsert = TablesInsert<'programs'>;
export type ProgramUpdate = TablesUpdate<'programs'>;

export type ScholarshipRow = Tables<'scholarships'>;
export type UniversityProfileRow = Tables<'university_profiles'>;
export type UniversitySourceRow = Tables<'university_sources'>;
export type ProgramIntelligenceRow = Tables<'program_intelligence'>;
export type ProgramTeachingLanguageRow =
  Tables<'program_teaching_languages'>;
export type ProgramOfferingRow = Tables<'program_offerings'>;
export type ProgramIntakeRow = Tables<'program_intakes'>;
export type ProgramCostPeriodRow = Tables<'program_cost_periods'>;
export type ProgramCostItemRow = Tables<'program_cost_items'>;
export type ProgramSubjectRow = Tables<'program_subjects'>;
export type SubjectTaxonomyRow = Tables<'subject_taxonomy'>;
export type QualificationSourceRow = Tables<'qualification_sources'>;
export type AwardingBodyRow = Tables<'awarding_bodies'>;
export type QualificationSystemRow = Tables<'qualification_systems'>;
export type QualificationAliasRow = Tables<'qualification_aliases'>;
export type QualificationGradingScaleRow =
  Tables<'qualification_grading_scales'>;
export type QualificationGradeBandRow =
  Tables<'qualification_grade_bands'>;
export type QualificationSubjectLevelRow =
  Tables<'qualification_subject_levels'>;
export type SecondarySubjectRow = Tables<'secondary_subjects'>;
export type AssessmentDefinitionRow = Tables<'assessment_definitions'>;
export type AssessmentScaleRow = Tables<'assessment_scales'>;
export type AssessmentComponentRow = Tables<'assessment_components'>;
export type ProgramRequirementSetRow = Tables<'program_requirement_sets'>;
export type ProgramRequirementResidencyRow =
  Tables<'program_requirement_residencies'>;
export type ProgramAcademicRequirementRow =
  Tables<'program_academic_requirements'>;
export type ProgramGradeProfileRequirementRow =
  Tables<'program_grade_profile_requirements'>;
export type ProgramSubjectRequirementGroupRow =
  Tables<'program_subject_requirement_groups'>;
export type ProgramSubjectRequirementRow =
  Tables<'program_subject_requirements'>;
export type ProgramAssessmentRequirementGroupRow =
  Tables<'program_assessment_requirement_groups'>;
export type ProgramAssessmentRequirementRow =
  Tables<'program_assessment_requirements'>;
export type ProgramAssessmentComponentRequirementRow =
  Tables<'program_assessment_component_requirements'>;
export type CatalogSourceRow = Tables<'catalog_sources'>;
export type CatalogEvidenceRow = Tables<'catalog_evidence'>;
export type CatalogVerificationEventRow =
  Tables<'catalog_verification_events'>;

export type UserProfileRow = Tables<'user_profiles'>;
export type UserProfileInsert = TablesInsert<'user_profiles'>;
export type UserProfileUpdate = TablesUpdate<'user_profiles'>;
export type UserPipelineRow = Tables<'user_pipelines'>;
export type UserPipelineInsert = TablesInsert<'user_pipelines'>;
export type ApplicantSecondaryCredentialRow =
  Tables<'applicant_secondary_credentials'>;
export type ApplicantSecondaryCredentialInsert =
  TablesInsert<'applicant_secondary_credentials'>;
export type ApplicantCredentialSubjectRow =
  Tables<'applicant_credential_subjects'>;
export type ApplicantCredentialSubjectInsert =
  TablesInsert<'applicant_credential_subjects'>;
export type ApplicantCredentialMappingRow =
  Tables<'applicant_credential_mappings'>;
export type ApplicantAssessmentAttemptRow =
  Tables<'applicant_assessment_attempts'>;
export type ApplicantAssessmentAttemptInsert =
  TablesInsert<'applicant_assessment_attempts'>;
export type ApplicantAssessmentScoreRow =
  Tables<'applicant_assessment_scores'>;
export type ApplicantAssessmentScoreInsert =
  TablesInsert<'applicant_assessment_scores'>;

export function toJson(value: unknown): Json {
  return JSON.parse(JSON.stringify(value)) as Json;
}
