import { create } from 'zustand';
import {
  type DegreeLevel,
  type DestinationRegion,
  type FundingNeed,
  type SpokenLanguage,
} from '../types/university';
import { syncProfile } from '@/app/actions/profileActions';
import { sanitizeDestinationRegions } from '@/lib/destinations';
import type {
  AssessmentAttemptDraft,
  SecondaryCredentialDraft,
} from '@/types/qualifications';

export interface OnboardingProfile {
  degree_level: DegreeLevel;
  citizenship_country_code: string | null;
  residency_country_code: string | null;
  languages: SpokenLanguage[];
  will_learn_language: boolean;
  target_intake: string | null;
  age_bracket: string | null;
  extracurriculars: string[];
  core_discipline: string | null;
  secondary_credentials: SecondaryCredentialDraft[];
  assessment_attempts: AssessmentAttemptDraft[];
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
  setLanguages: (languages: SpokenLanguage[]) => void;
  setWillLearnLanguage: (willLearn: boolean) => void;
  setTargetIntake: (intake: string | null) => void;
  setAgeBracket: (age: string | null) => void;
  setExtracurriculars: (activities: string[]) => void;
  setCoreDiscipline: (discipline: string | null) => void;
  setSecondaryCredentials: (
    credentials: SecondaryCredentialDraft[],
  ) => void;
  setAssessmentAttempts: (attempts: AssessmentAttemptDraft[]) => void;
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
    const profile: Partial<OnboardingProfile> = {
      degree_level: state.degree_level,
      citizenship_country_code: state.citizenship_country_code,
      residency_country_code: state.residency_country_code,
      languages: state.languages,
      will_learn_language: state.will_learn_language,
      target_intake: state.target_intake,
      age_bracket: state.age_bracket,
      extracurriculars: state.extracurriculars,
      core_discipline: state.core_discipline,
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
  languages: [],
  will_learn_language: false,
  target_intake: null,
  age_bracket: null,
  extracurriculars: [],
  core_discipline: null,
  secondary_credentials: [],
  assessment_attempts: [],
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
  setLanguages: (languages) => { set({ languages: languages }); autoSync(get()); },
  setWillLearnLanguage: (willLearn) => { set({ will_learn_language: willLearn }); autoSync(get()); },
  setTargetIntake: (intake) => { set({ target_intake: intake }); autoSync(get()); },
  setAgeBracket: (age) => { set({ age_bracket: age }); autoSync(get()); },
  setExtracurriculars: (activities) => { set({ extracurriculars: activities }); autoSync(get()); },
  setCoreDiscipline: (discipline) => { set({ core_discipline: discipline }); autoSync(get()); },
  setSecondaryCredentials: (credentials) => {
    set({ secondary_credentials: credentials });
  },
  setAssessmentAttempts: (attempts) => {
    set({ assessment_attempts: attempts });
  },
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
