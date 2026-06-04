export type Proficiency = 'Native' | 'Fluent/C1+' | 'Intermediate/B1' | 'Basic';
export interface SpokenLanguage {
  language: string;
  proficiency: Proficiency;
}
export type CurriculumType = 'IB Diploma' | 'British A-Levels/IGCSE' | 'US High School Diploma (GPA)' | 'National Curriculum (Percentage %)' | 'European (Abitur/Matura)' | 'French Baccalauréat';

export interface FormalEnglishCert {
  type: 'IELTS' | 'TOEFL' | 'Duolingo' | 'None';
  score: number | null;
}

export interface StandardizedTest {
  type: 'SAT' | 'ACT' | 'GRE' | 'GMAT' | 'None';
  score: number | null;
}
export type EcosystemType = 'global_hub' | 'traditional_crucible' | 'emerging_frontier';
export type RigorType = 'ruthless' | 'collaborative' | 'efficient';

// Used by the matching layer (useProfileStore, matchingEngine).
export type Trajectory = 'founder' | 'sovereign' | 'institutional' | 'deep_tech';
export type Ecosystem = EcosystemType;
export type Rigor = RigorType;
export type FundingNeed = 'FULLY_FUNDED' | 'ZERO_TUITION' | 'STRICT' | 'MODERATE';

export interface University {
  id: string;
  name: string;
  slug: string;
  country: string;
  city: string;
  global_ranking: number | null;
  image_url: string | null;
  created_at: string;
}

export interface Program {
  id: string;
  university_id: string;
  title: string;
  degree_level: "Bachelor's" | "Master's" | "PhD";
  duration_months: number | null;
  tuition_per_semester: number;
  
  accepted_curriculums: string[];
  min_gpa_us: number | null;
  min_ib_score: number | null;
  min_percentage_score: number | null;
  requires_sat: boolean;
  requires_gre: boolean;
  requires_gmat: boolean;
  
  min_ielts_score: number | null;
  min_toefl_score: number | null;
  min_duolingo_score: number | null;
  instruction_language: string;
  has_foundation_year: boolean;
  
  created_at: string;
}

export interface Scholarship {
  id: string;
  program_id: string | null;
  university_id: string | null;
  name: string;
  funding_type: 'Fully Funded' | 'Zero Tuition';
  monthly_stipend_eur: number;
  eligible_citizenships: string[];
  eligible_residencies: string[];
  max_age_limit: number | null;
  extracurricular_requirements: string[];
  application_deadline: string | null;
  created_at: string;
}

export interface UniversityPin {
  id: string;
  slug: string;
  name: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  matchScore?: number;
  global_ranking: number | null;
}

export type FullUniversityPin = UniversityPin & {
  acceptance_rate: number | null
  annual_tuition_eur: number | null
  ecosystem: string
  rigor: string
  core_disciplines: string[]
  image_url: string | null
  overview_description?: string
  atmosphere?: string
  requirements_summary?: string
  known_for?: string[]
  pros?: string[]
  cons?: string[]
  student_sentiment_score?: number
  cost_of_living_summary?: string
  student_quotes?: { theme: string; summary: string }[]
  programs?: {
    tuition_domestic: number | null
    tuition_international: number | null
    core_disciplines: string[]
    admission_requirements: Record<string, string>
  }[]
}
