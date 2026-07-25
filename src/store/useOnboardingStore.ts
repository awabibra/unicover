import { create } from 'zustand';
import {
  type CurriculumType,
  type DegreeLevel,
  type DestinationRegion,
  type FormalEnglishCert,
  type FundingNeed,
  type SpokenLanguage,
  type StandardizedTest,
} from '../types/university';
import { syncProfile } from '@/app/actions/profileActions';
import { sanitizeDestinationRegions } from '@/lib/destinations';

export interface OnboardingProfile {
  degree_level: DegreeLevel;
  citizenship_country_code: string | null;
  residency_country_code: string | null;
  diploma_country_code: string | null;
  languages: SpokenLanguage[];
  will_learn_language: boolean;
  formal_english_cert: FormalEnglishCert | null;
  target_intake: string | null;
  age_bracket: string | null;
  curriculum: CurriculumType | null;
  academic_score: number | null;
  academic_grades: string[];
  standardized_test: StandardizedTest | null;
  extracurriculars: string[];
  core_discipline: string | null;
  baseline_gpa: number; 
  strongest_subjects: string[]; 
  target_regions: DestinationRegion[];
  max_annual_tuition: number; 
  max_monthly_living: number; 
  funding_need: FundingNeed | null;
  primary_objective: string | null;
  dealbreakers: string; 
  has_university_credits: boolean | null;
}

interface OnboardingState extends OnboardingProfile {
  setDegreeLevel: (level: DegreeLevel) => void;
  setCitizenshipCountryCode: (countryCode: string | null) => void;
  setResidencyCountryCode: (countryCode: string | null) => void;
  setDiplomaCountryCode: (countryCode: string | null) => void;
  setLanguages: (languages: SpokenLanguage[]) => void;
  setWillLearnLanguage: (willLearn: boolean) => void;
  setFormalEnglishCert: (cert: FormalEnglishCert | null) => void;
  setTargetIntake: (intake: string | null) => void;
  setAgeBracket: (age: string | null) => void;
  setCurriculum: (curriculum: CurriculumType | null) => void;
  setAcademicScore: (score: number | null) => void;
  setAcademicGrades: (grades: string[]) => void;
  setStandardizedTest: (test: StandardizedTest | null) => void;
  setExtracurriculars: (activities: string[]) => void;
  setCoreDiscipline: (discipline: string | null) => void;
  setBaselineGpa: (gpa: number) => void;
  setStrongestSubjects: (subjects: string[]) => void;
  setTargetRegions: (regions: DestinationRegion[]) => void;
  setMaxAnnualTuition: (tuition: number) => void;
  setMaxMonthlyLiving: (living: number) => void;
  setFundingNeed: (funding: FundingNeed | null) => void;
  setPrimaryObjective: (objective: string | null) => void;
  setDealbreakers: (dealbreakers: string) => void;
  setHasUniversityCredits: (hasCredits: boolean | null) => void;
}

// Debounce timer to prevent spamming the database
let syncTimeout: NodeJS.Timeout | null = null;

const autoSync = (state: OnboardingState) => {
  if (syncTimeout) clearTimeout(syncTimeout);
  syncTimeout = setTimeout(() => {
    const profile: OnboardingProfile = {
      degree_level: state.degree_level,
      citizenship_country_code: state.citizenship_country_code,
      residency_country_code: state.residency_country_code,
      diploma_country_code: state.diploma_country_code,
      languages: state.languages,
      will_learn_language: state.will_learn_language,
      formal_english_cert: state.formal_english_cert,
      target_intake: state.target_intake,
      age_bracket: state.age_bracket,
      curriculum: state.curriculum,
      academic_score: state.academic_score,
      academic_grades: state.academic_grades,
      standardized_test: state.standardized_test,
      extracurriculars: state.extracurriculars,
      core_discipline: state.core_discipline,
      baseline_gpa: state.baseline_gpa,
      strongest_subjects: state.strongest_subjects,
      target_regions: state.target_regions,
      max_annual_tuition: state.max_annual_tuition,
      max_monthly_living: state.max_monthly_living,
      funding_need: state.funding_need,
      primary_objective: state.primary_objective,
      dealbreakers: state.dealbreakers,
      has_university_credits: state.has_university_credits,
    };

    syncProfile(profile).catch((error) =>
      console.error('Profile auto-sync failed', error),
    );
  }, 1000);
};

export const useOnboardingStore = create<OnboardingState>((set, get) => ({
  degree_level: "Bachelor's",
  citizenship_country_code: null,
  residency_country_code: null,
  diploma_country_code: null,
  languages: [],
  will_learn_language: false,
  formal_english_cert: null,
  target_intake: null,
  age_bracket: null,
  curriculum: null,
  academic_score: null,
  academic_grades: [],
  standardized_test: null,
  extracurriculars: [],
  core_discipline: null,
  baseline_gpa: 0,
  strongest_subjects: [],
  target_regions: [],
  max_annual_tuition: 0,
  max_monthly_living: 0,
  funding_need: null,
  primary_objective: null,
  dealbreakers: "",
  has_university_credits: null,
  
  setDegreeLevel: (level) => { set({ degree_level: level }); autoSync(get()); },
  setCitizenshipCountryCode: (countryCode) => {
    set({ citizenship_country_code: countryCode });
    autoSync(get());
  },
  setResidencyCountryCode: (countryCode) => {
    set({ residency_country_code: countryCode });
    autoSync(get());
  },
  setDiplomaCountryCode: (countryCode) => {
    set({ diploma_country_code: countryCode });
    autoSync(get());
  },
  setLanguages: (languages) => { set({ languages: languages }); autoSync(get()); },
  setWillLearnLanguage: (willLearn) => { set({ will_learn_language: willLearn }); autoSync(get()); },
  setFormalEnglishCert: (cert) => { set({ formal_english_cert: cert }); autoSync(get()); },
  setTargetIntake: (intake) => { set({ target_intake: intake }); autoSync(get()); },
  setAgeBracket: (age) => { set({ age_bracket: age }); autoSync(get()); },
  setCurriculum: (curriculum) => { set({ curriculum: curriculum }); autoSync(get()); },
  setAcademicScore: (score) => { set({ academic_score: score }); autoSync(get()); },
  setAcademicGrades: (grades) => { set({ academic_grades: grades }); autoSync(get()); },
  setStandardizedTest: (test) => { set({ standardized_test: test }); autoSync(get()); },
  setExtracurriculars: (activities) => { set({ extracurriculars: activities }); autoSync(get()); },
  setCoreDiscipline: (discipline) => { set({ core_discipline: discipline }); autoSync(get()); },
  setBaselineGpa: (gpa) => { set({ baseline_gpa: gpa }); autoSync(get()); },
  setStrongestSubjects: (subjects) => { set({ strongest_subjects: subjects }); autoSync(get()); },
  setTargetRegions: (regions) => {
    set({ target_regions: sanitizeDestinationRegions(regions) });
    autoSync(get());
  },
  setMaxAnnualTuition: (tuition) => { set({ max_annual_tuition: tuition }); autoSync(get()); },
  setMaxMonthlyLiving: (living) => { set({ max_monthly_living: living }); autoSync(get()); },
  setFundingNeed: (funding) => { set({ funding_need: funding }); autoSync(get()); },
  setPrimaryObjective: (objective) => { set({ primary_objective: objective }); autoSync(get()); },
  setDealbreakers: (dealbreakers) => { set({ dealbreakers: dealbreakers }); autoSync(get()); },
  setHasUniversityCredits: (hasCredits) => { set({ has_university_credits: hasCredits }); autoSync(get()); },
}));
