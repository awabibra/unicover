import type {
  ScholarshipRow,
  UniversityRow,
} from './database';

export type Proficiency = 'Native' | 'Fluent/C1+' | 'Intermediate/B1' | 'Basic';

export interface SpokenLanguage {
  language: string;
  proficiency: Proficiency;
}

export type CurriculumType =
  | 'IB Diploma'
  | 'British A-Levels/IGCSE'
  | 'US High School Diploma (GPA)'
  | 'National Curriculum (Percentage %)'
  | 'European (Abitur/Matura)'
  | 'French Baccalauréat';

export interface FormalEnglishCert {
  type: 'IELTS' | 'TOEFL' | 'Duolingo' | 'None';
  score: number | null;
}

export interface StandardizedTest {
  type: 'SAT' | 'ACT' | 'None';
  score: number | null;
}

export type DegreeLevel = "Bachelor's";
export type DestinationRegion = 'Europe' | 'Asia' | 'Africa' | 'Pacific';
export type EcosystemType =
  | 'global_hub'
  | 'traditional_crucible'
  | 'emerging_frontier';
export type FundingNeed =
  | 'FULLY_FUNDED'
  | 'ZERO_TUITION'
  | 'STRICT'
  | 'MODERATE';

export type University = UniversityRow;
export type Scholarship = ScholarshipRow;
export type UniversityCatalogStatus = 'draft' | 'verified' | 'archived';
export type ProgramCatalogStatus =
  | 'verified_matchable'
  | 'discovery_only'
  | 'draft'
  | 'archived';

export type UniversityPin = Pick<
  UniversityRow,
  | 'id'
  | 'slug'
  | 'name'
  | 'city'
  | 'country'
  | 'country_code'
  | 'lat'
  | 'lng'
> & {
  canonical_name: string;
  catalog_status: 'verified';
  destination_region: DestinationRegion;
};

export type CatalogIntake = {
  id: string;
  name: string;
  academic_year_start: number;
  starts_on: string | null;
  application_opens_on: string | null;
  application_deadline: string | null;
  deadline_type: 'fixed' | 'rolling' | 'not_published';
  application_status: 'upcoming' | 'open' | 'rolling' | 'closed';
};

export type CatalogCost = {
  academic_year_start: number;
  currency_code: string;
  tuition_amount: number;
  tuition_cadence:
    | 'one_time'
    | 'per_year'
    | 'per_semester'
    | 'per_credit'
    | 'total_program';
  required_fees_complete: boolean;
  required_fees: Array<{
    fee_type: string;
    label: string;
    amount: number;
    cadence: string;
  }>;
};

export type CatalogRequirementSet = {
  id: string;
  qualification_system: {
    code: string;
    name: string;
  };
  diploma_country_code: string | null;
  academic_year_start: number;
  last_verified_at: string;
  residency_scope: 'global' | 'restricted';
  residency_rules: Array<{
    country_code: string;
    eligibility: 'eligible' | 'ineligible';
  }>;
  minimum_age: number | null;
  maximum_age: number | null;
  academic_requirements: Array<{
    credential_name: string;
    metric: string;
    comparator: string;
    threshold: number | null;
    scale_max: number | null;
    requirement_text: string | null;
  }>;
  subject_requirements: Array<{
    subject_name: string;
    minimum_grade: string | null;
    is_required: boolean;
  }>;
  language_requirements: Array<{
    language_tag: string;
    test_code: string;
    minimum_overall: number | null;
    exemption_text: string | null;
  }>;
  test_requirements: Array<{
    test_code: string;
    requirement_status: 'required' | 'optional' | 'not_required';
    minimum_score: number | null;
  }>;
};

export type CatalogProgram = {
  id: string;
  title: string;
  degree_level: "Bachelor's";
  catalog_status: 'verified_matchable' | 'discovery_only';
  official_program_url: string;
  official_application_url: string | null;
  last_verified_at: string;
  teaching_languages: string[];
  duration_months: number | null;
  study_mode: 'on_campus' | 'hybrid' | 'online' | null;
  campus: string | null;
  subjects: Array<{
    code: string;
    name: string;
    is_primary: boolean;
  }>;
  active_intakes: CatalogIntake[];
  international_cost: CatalogCost | null;
  requirement_sets: CatalogRequirementSet[];
};

export type FullUniversityPin = UniversityPin & {
  institution_type: string;
  official_website_url: string;
  recognition_status: string | null;
  last_verified_at: string;
  image_url: string | null;
  core_disciplines: string[];
  programs: CatalogProgram[];
};
