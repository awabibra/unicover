import { create } from 'zustand';
import { University, FundingNeed, SpokenLanguage, CurriculumType, FormalEnglishCert, StandardizedTest } from '../types/university';
import { syncProfile } from '@/app/actions/profileActions';

export interface OnboardingProfile {
  degree_level: string | null;
  citizenship: string | null;
  residency: string | null;
  languages: SpokenLanguage[];
  will_learn_language: boolean;
  formal_english_cert: FormalEnglishCert | null;
  target_intake: string | null;
  age_bracket: string | null;
  curriculum: CurriculumType | null;
  undergrad_region: string | null;
  undergrad_grade: string | number | null;
  academic_score: number | null;
  academic_grades: string[];
  standardized_test: StandardizedTest | null;
  extracurriculars: string[];
  core_discipline: string | null;
  baseline_gpa: number; 
  strongest_subjects: string[]; 
  target_regions: string[]; 
  max_annual_tuition: number; 
  max_monthly_living: number; 
  funding_need: FundingNeed | null;
  primary_objective: string | null;
  dealbreakers: string; 
  matched_universities: University[];
  has_university_credits: boolean | null;
}

interface OnboardingState extends OnboardingProfile {
  setDegreeLevel: (level: string | null) => void;
  setCitizenship: (citizenship: string | null) => void;
  setResidency: (residency: string | null) => void;
  setLanguages: (languages: SpokenLanguage[]) => void;
  setWillLearnLanguage: (willLearn: boolean) => void;
  setFormalEnglishCert: (cert: FormalEnglishCert | null) => void;
  setTargetIntake: (intake: string | null) => void;
  setAgeBracket: (age: string | null) => void;
  setCurriculum: (curriculum: CurriculumType | null) => void;
  setUndergradRegion: (region: string | null) => void;
  setUndergradGrade: (grade: string | number | null) => void;
  setAcademicScore: (score: number | null) => void;
  setAcademicGrades: (grades: string[]) => void;
  setStandardizedTest: (test: StandardizedTest | null) => void;
  setExtracurriculars: (activities: string[]) => void;
  setCoreDiscipline: (discipline: string | null) => void;
  setBaselineGpa: (gpa: number) => void;
  setStrongestSubjects: (subjects: string[]) => void;
  setTargetRegions: (regions: string[]) => void;
  setMaxAnnualTuition: (tuition: number) => void;
  setMaxMonthlyLiving: (living: number) => void;
  setFundingNeed: (funding: FundingNeed | null) => void;
  setPrimaryObjective: (objective: string | null) => void;
  setDealbreakers: (dealbreakers: string) => void;
  setMatchedUniversities: (universities: University[]) => void;
  setHasUniversityCredits: (hasCredits: boolean | null) => void;
}

// Debounce timer to prevent spamming the database
let syncTimeout: NodeJS.Timeout | null = null;

const autoSync = (state: OnboardingState) => {
  if (syncTimeout) clearTimeout(syncTimeout);
  syncTimeout = setTimeout(() => {
    // Fire and forget
    syncProfile(state).catch(err => console.error("Auto-sync failed", err));
  }, 1000); // 1s debounce
};

export const useOnboardingStore = create<OnboardingState>((set, get) => ({
  degree_level: null,
  citizenship: null,
  residency: null,
  languages: [],
  will_learn_language: false,
  formal_english_cert: null,
  target_intake: null,
  age_bracket: null,
  curriculum: null,
  undergrad_region: null,
  undergrad_grade: null,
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
  matched_universities: [],
  has_university_credits: null,
  
  setDegreeLevel: (level) => { set({ degree_level: level }); autoSync(get()); },
  setCitizenship: (citizenship) => { set({ citizenship: citizenship }); autoSync(get()); },
  setResidency: (residency) => { set({ residency: residency }); autoSync(get()); },
  setLanguages: (languages) => { set({ languages: languages }); autoSync(get()); },
  setWillLearnLanguage: (willLearn) => { set({ will_learn_language: willLearn }); autoSync(get()); },
  setFormalEnglishCert: (cert) => { set({ formal_english_cert: cert }); autoSync(get()); },
  setTargetIntake: (intake) => { set({ target_intake: intake }); autoSync(get()); },
  setAgeBracket: (age) => { set({ age_bracket: age }); autoSync(get()); },
  setCurriculum: (curriculum) => { set({ curriculum: curriculum }); autoSync(get()); },
  setUndergradRegion: (region) => { set({ undergrad_region: region }); autoSync(get()); },
  setUndergradGrade: (grade) => { set({ undergrad_grade: grade }); autoSync(get()); },
  setAcademicScore: (score) => { set({ academic_score: score }); autoSync(get()); },
  setAcademicGrades: (grades) => { set({ academic_grades: grades }); autoSync(get()); },
  setStandardizedTest: (test) => { set({ standardized_test: test }); autoSync(get()); },
  setExtracurriculars: (activities) => { set({ extracurriculars: activities }); autoSync(get()); },
  setCoreDiscipline: (discipline) => { set({ core_discipline: discipline }); autoSync(get()); },
  setBaselineGpa: (gpa) => { set({ baseline_gpa: gpa }); autoSync(get()); },
  setStrongestSubjects: (subjects) => { set({ strongest_subjects: subjects }); autoSync(get()); },
  setTargetRegions: (regions) => { set({ target_regions: regions }); autoSync(get()); },
  setMaxAnnualTuition: (tuition) => { set({ max_annual_tuition: tuition }); autoSync(get()); },
  setMaxMonthlyLiving: (living) => { set({ max_monthly_living: living }); autoSync(get()); },
  setFundingNeed: (funding) => { set({ funding_need: funding }); autoSync(get()); },
  setPrimaryObjective: (objective) => { set({ primary_objective: objective }); autoSync(get()); },
  setDealbreakers: (dealbreakers) => { set({ dealbreakers: dealbreakers }); autoSync(get()); },
  setMatchedUniversities: (universities) => { set({ matched_universities: universities }); autoSync(get()); },
  setHasUniversityCredits: (hasCredits) => { set({ has_university_credits: hasCredits }); autoSync(get()); },
}));
