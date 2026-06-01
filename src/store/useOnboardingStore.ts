import { create } from 'zustand';
import { University } from '../types/university';

export interface OnboardingProfile {
  core_discipline: string | null;
  baseline_gpa: number; 
  strongest_subjects: string[]; 
  target_regions: string[]; 
  max_annual_tuition: number; 
  max_monthly_living: number; 
  primary_objective: string | null;
  dealbreakers: string; 
  matched_universities: University[];
}

interface OnboardingState extends OnboardingProfile {
  setCoreDiscipline: (discipline: string | null) => void;
  setBaselineGpa: (gpa: number) => void;
  setStrongestSubjects: (subjects: string[]) => void;
  setTargetRegions: (regions: string[]) => void;
  setMaxAnnualTuition: (tuition: number) => void;
  setMaxMonthlyLiving: (living: number) => void;
  setPrimaryObjective: (objective: string | null) => void;
  setDealbreakers: (dealbreakers: string) => void;
  setMatchedUniversities: (universities: University[]) => void;
}

export const useOnboardingStore = create<OnboardingState>((set) => ({
  core_discipline: null,
  baseline_gpa: 0,
  strongest_subjects: [],
  target_regions: [],
  max_annual_tuition: 0,
  max_monthly_living: 0,
  primary_objective: null,
  dealbreakers: "",
  matched_universities: [],
  
  setCoreDiscipline: (discipline) => set({ core_discipline: discipline }),
  setBaselineGpa: (gpa) => set({ baseline_gpa: gpa }),
  setStrongestSubjects: (subjects) => set({ strongest_subjects: subjects }),
  setTargetRegions: (regions) => set({ target_regions: regions }),
  setMaxAnnualTuition: (tuition) => set({ max_annual_tuition: tuition }),
  setMaxMonthlyLiving: (living) => set({ max_monthly_living: living }),
  setPrimaryObjective: (objective) => set({ primary_objective: objective }),
  setDealbreakers: (dealbreakers) => set({ dealbreakers: dealbreakers }),
  setMatchedUniversities: (universities) => set({ matched_universities: universities }),
}));
