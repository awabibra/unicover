import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface University {
  id: string;
  name: string;
  matchPercentage: number;
  image: string;
}

interface PipelineState {
  savedUniversities: University[];
  addUniversity: (university: University) => void;
  removeUniversity: (id: string) => void;
}

export const usePipelineStore = create<PipelineState>()(
  persist(
    (set) => ({
      savedUniversities: [],
      addUniversity: (university) => 
        set((state) => {
          if (state.savedUniversities.some((u) => u.id === university.id)) {
            return state;
          }
          return { savedUniversities: [...state.savedUniversities, university] };
        }),
      removeUniversity: (id) =>
        set((state) => ({
          savedUniversities: state.savedUniversities.filter((u) => u.id !== id),
        })),
    }),
    {
      name: 'unios-pipeline',
    }
  )
);
