"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useOnboardingStore } from "@/store/useOnboardingStore";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const objectives = [
  "Corporate/Industry track",
  "Academic/Research track",
  "Founder/Startup ecosystem",
  "Keep my options open"
];

const extracurricularOptions = [
  "2+ Years Work Experience",
  "Published Research",
  "Founder/Leadership",
  "International Volunteering"
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, scale: 0.95, y: 10 },
  show: { 
    opacity: 1, 
    scale: 1,
    y: 0,
    transition: {
      type: "spring" as const,
      stiffness: 300,
      damping: 24
    }
  }
};

export default function OnboardingStep7() {
  const router = useRouter();
  
  const primaryObjective = useOnboardingStore((state) => state.primary_objective);
  const setPrimaryObjective = useOnboardingStore((state) => state.setPrimaryObjective);

  const extracurriculars = useOnboardingStore((state) => state.extracurriculars);
  const setExtracurriculars = useOnboardingStore((state) => state.setExtracurriculars);

  // We map the global state directly to local selection so it feels instant
  const [selectedObjective, setSelectedObjective] = useState<string | null>(primaryObjective);

  const toggleExtracurricular = (option: string) => {
    if (extracurriculars.includes(option)) {
      setExtracurriculars(extracurriculars.filter(o => o !== option));
    } else {
      setExtracurriculars([...extracurriculars, option]);
    }
  };

  const handleContinue = () => {
    if (!selectedObjective) return;
    setPrimaryObjective(selectedObjective);
    router.push('/onboarding/step-8');
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen bg-[#0A0A0A] text-zinc-400 flex flex-col items-center justify-center p-6 relative overflow-hidden pb-32"
    >
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#7C3AED]/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="text-center mb-12 z-10 w-full max-w-4xl mx-auto flex flex-col items-center mt-10">
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="text-4xl md:text-5xl font-bold text-white mb-12 tracking-tight"
        >
          What is the primary goal of this degree?
        </motion.h1>
        
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-2xl"
        >
          {objectives.map((objective) => {
            const isSelected = selectedObjective === objective;
            const isOtherSelected = selectedObjective && !isSelected;
            
            return (
              <motion.div
                key={objective}
                variants={itemVariants}
                whileHover={!selectedObjective ? { scale: 1.02 } : {}}
                whileTap={!selectedObjective ? { scale: 0.98 } : {}}
                onClick={() => setSelectedObjective(objective)}
                className={cn(
                  "relative rounded-2xl border p-8 cursor-pointer text-center backdrop-blur-md transition-all duration-300 flex flex-col justify-center min-h-[140px]",
                  // Base & Hover States (when nothing is selected yet)
                  !isSelected && !selectedObjective && "border-white/10 bg-white/[0.03] hover:border-white/30 hover:bg-white/[0.08]",
                  // Dimmed State (when another card is selected)
                  isOtherSelected && "border-white/5 bg-white/[0.01] opacity-40 scale-[0.98]",
                  // Active / Selected State
                  isSelected && "border-[#7C3AED]/50 bg-[#7C3AED]/20 shadow-[0_0_40px_rgba(124,58,237,0.15)] scale-[0.98]"
                )}
              >
                {/* Inner glowing edge for selected state */}
                {isSelected && (
                  <div className="absolute inset-0 rounded-2xl border border-[#7C3AED]/40 pointer-events-none" />
                )}
                
                <h3 className={cn(
                  "text-xl font-medium tracking-tight transition-colors duration-300",
                  isSelected ? "text-white" : "text-zinc-300"
                )}>
                  {objective}
                </h3>
              </motion.div>
            );
          })}
        </motion.div>

        {/* The Edge Factor */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="w-full max-w-2xl mt-16"
        >
          <h2 className="text-sm text-zinc-500 uppercase tracking-widest font-medium mb-2">The Edge Factor (Optional)</h2>
          <p className="text-zinc-500 text-sm mb-6">Elite scholarships weigh experience heavily.</p>
          
          <div className="flex flex-wrap justify-center gap-3">
            {extracurricularOptions.map((option) => {
              const isSelected = extracurriculars.includes(option);
              return (
                <button
                  key={option}
                  onClick={() => toggleExtracurricular(option)}
                  className={cn(
                    "rounded-full px-6 py-3 text-sm font-medium transition-all duration-300 border backdrop-blur-md",
                    isSelected 
                      ? "bg-[#7C3AED] border-[#7C3AED] text-white shadow-[0_0_20px_rgba(124,58,237,0.4)]" 
                      : "bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white hover:bg-white/5"
                  )}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* Continue Button */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="fixed bottom-12 left-0 right-0 flex justify-center z-20"
      >
        <button
          onClick={handleContinue}
          disabled={!selectedObjective}
          className={cn(
            "px-8 py-4 rounded-full font-medium transition-all duration-300 backdrop-blur-md flex items-center gap-2",
            !selectedObjective 
              ? "bg-white/5 text-zinc-500 cursor-not-allowed border border-white/5" 
              : "bg-white text-black hover:bg-zinc-200 hover:scale-105 shadow-[0_0_40px_rgba(255,255,255,0.2)]"
          )}
        >
          Continue
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </button>
      </motion.div>
    </motion.div>
  );
}
