import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Trajectory, Ecosystem, Rigor } from "../types/university";

interface ProfileState {
  trajectory: Trajectory;
  ecosystem: Ecosystem;
  rigor: Rigor;
  maxTuition: number;
  
  setTrajectory: (trajectory: Trajectory) => void;
  setEcosystem: (ecosystem: Ecosystem) => void;
  setRigor: (rigor: Rigor) => void;
  setMaxTuition: (maxTuition: number) => void;
}

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      trajectory: "founder",
      ecosystem: "global_hub",
      rigor: "ruthless",
      maxTuition: 15000,
      
      setTrajectory: (trajectory) => set({ trajectory }),
      setEcosystem: (ecosystem) => set({ ecosystem }),
      setRigor: (rigor) => set({ rigor }),
      setMaxTuition: (maxTuition) => set({ maxTuition }),
    }),
    {
      name: "unios-profile",
    }
  )
);
