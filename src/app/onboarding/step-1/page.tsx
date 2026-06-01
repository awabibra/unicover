"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useOnboardingStore } from "@/store/useOnboardingStore";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const disciplines = [
  "Medicine & Health Sciences",
  "Engineering & Technology",
  "Natural Sciences & Mathematics",
  "Business & Economics",
  "Law & Public Policy",
  "Humanities & Social Sciences",
  "Arts, Architecture & Design"
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, scale: 0.9 },
  show: { 
    opacity: 1, 
    scale: 1,
    transition: {
      type: "spring" as const,
      stiffness: 300,
      damping: 20
    }
  }
};

export default function OnboardingStep1() {
  const [selected, setSelected] = useState<string | null>(null);
  const router = useRouter();
  const setCoreDiscipline = useOnboardingStore((state) => state.setCoreDiscipline);

  const handleSelect = (discipline: string) => {
    if (selected) return; // Prevent multiple clicks
    setSelected(discipline);
    setCoreDiscipline(discipline);
    
    // Simulate programmatic advancement after 500ms
    setTimeout(() => {
      // Advance to Step 2
      router.push('/onboarding/step-2');
    }, 500);
  };

  return (
    <motion.div exit={{ opacity: 0, y: -10 }} className="min-h-screen bg-[#0A0A0A] text-zinc-400 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background ambient glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#7C3AED]/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="text-center mb-16 z-10">
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight"
        >
          What do you want to study?
        </motion.h1>
      </div>
      
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="flex flex-wrap justify-center gap-3 md:gap-4 max-w-4xl mx-auto z-10"
      >
        {disciplines.map((discipline) => {
          const isSelected = selected === discipline;
          
          return (
            <motion.button
              key={discipline}
              variants={itemVariants}
              whileHover={!selected ? { scale: 1.05 } : {}}
              whileTap={!selected ? { scale: 0.95 } : {}}
              onClick={() => handleSelect(discipline)}
              className={cn(
                "rounded-full px-6 py-3 text-sm md:text-base border backdrop-blur-md cursor-pointer outline-none",
                // Base state & hover state if not selected
                !isSelected && !selected && "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white hover:border-white/30 hover:bg-white/10 transition-colors duration-300",
                // Unselected items when something else is selected (fade out)
                !isSelected && selected && "border-white/5 bg-white/[0.01] text-zinc-600 opacity-50 scale-95 transition-all duration-500",
                // Selected state: Solid premium color (pure white text on deep violet)
                isSelected && "bg-[#7C3AED] border-[#7C3AED] text-white shadow-[0_0_20px_rgba(124,58,237,0.4)] transition-all duration-300"
              )}
            >
              {discipline}
            </motion.button>
          );
        })}
      </motion.div>
    </motion.div>
  );
}
