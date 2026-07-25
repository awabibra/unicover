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
export type QualificationSystemRow = Tables<'qualification_systems'>;
export type ProgramRequirementSetRow = Tables<'program_requirement_sets'>;
export type ProgramRequirementResidencyRow =
  Tables<'program_requirement_residencies'>;
export type ProgramAcademicRequirementRow =
  Tables<'program_academic_requirements'>;
export type ProgramSubjectRequirementRow =
  Tables<'program_subject_requirements'>;
export type ProgramLanguageRequirementRow =
  Tables<'program_language_requirements'>;
export type ProgramTestRequirementRow =
  Tables<'program_test_requirements'>;
export type CatalogSourceRow = Tables<'catalog_sources'>;
export type CatalogEvidenceRow = Tables<'catalog_evidence'>;
export type CatalogVerificationEventRow =
  Tables<'catalog_verification_events'>;

export type UserProfileRow = Tables<'user_profiles'>;
export type UserProfileInsert = TablesInsert<'user_profiles'>;
export type UserProfileUpdate = TablesUpdate<'user_profiles'>;
export type UserPipelineRow = Tables<'user_pipelines'>;
export type UserPipelineInsert = TablesInsert<'user_pipelines'>;

export function toJson(value: unknown): Json {
  return JSON.parse(JSON.stringify(value)) as Json;
}
