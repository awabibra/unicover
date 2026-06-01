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

const subjects = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Computer Science",
  "Literature",
  "History",
  "Economics"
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

export default function OnboardingStep2() {
  const [gpa, setGpa] = useState<number>(3.5);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  
  const router = useRouter();
  const setBaselineGpa = useOnboardingStore((state) => state.setBaselineGpa);
  const setStrongestSubjects = useOnboardingStore((state) => state.setStrongestSubjects);

  const toggleSubject = (subject: string) => {
    setSelectedSubjects(prev => 
      prev.includes(subject) 
        ? prev.filter(s => s !== subject)
        : [...prev, subject]
    );
  };

  const handleContinue = () => {
    if (selectedSubjects.length === 0) return;
    setBaselineGpa(gpa);
    setStrongestSubjects(selectedSubjects);
    router.push('/onboarding/step-3');
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen bg-[#0A0A0A] text-zinc-400 flex flex-col items-center justify-center p-6 relative overflow-hidden"
    >
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#7C3AED]/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="text-center mb-16 z-10 w-full max-w-2xl mx-auto flex flex-col items-center">
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="text-4xl md:text-5xl font-bold text-white mb-12 tracking-tight"
        >
          Where are you starting from?
        </motion.h1>

        {/* GPA Slider */}
        <div className="w-full max-w-md mb-16">
          <div className="flex flex-col items-center mb-6">
            <span className="text-sm text-zinc-500 uppercase tracking-widest mb-2 font-medium">Baseline GPA</span>
            <motion.span 
              key={gpa}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-6xl font-light text-white tracking-tighter"
            >
              {gpa.toFixed(1)}
            </motion.span>
          </div>
          
          <input
            type="range"
            min={2.0}
            max={4.0}
            step={0.1}
            value={gpa}
            onChange={(e) => setGpa(parseFloat(e.target.value))}
            className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer outline-none accent-[#7C3AED]"
            style={{
              background: `linear-gradient(to right, #7C3AED ${((gpa - 2.0) / (4.0 - 2.0)) * 100}%, rgba(255,255,255,0.1) ${((gpa - 2.0) / (4.0 - 2.0)) * 100}%)`
            }}
          />
          <div className="flex justify-between w-full mt-3 text-xs text-zinc-600 font-medium">
            <span>2.0</span>
            <span>4.0</span>
          </div>
        </div>

        {/* Subjects Grid */}
        <div className="w-full">
          <span className="block text-sm text-zinc-500 uppercase tracking-widest mb-6 font-medium text-center">Strongest Subjects</span>
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="flex flex-wrap justify-center gap-3 md:gap-4 max-w-3xl mx-auto"
          >
            {subjects.map((subject) => {
              const isSelected = selectedSubjects.includes(subject);
              
              return (
                <motion.button
                  key={subject}
                  variants={itemVariants}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => toggleSubject(subject)}
                  className={cn(
                    "rounded-full px-6 py-3 text-sm md:text-base border backdrop-blur-md cursor-pointer outline-none transition-all duration-300",
                    !isSelected && "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white hover:border-white/30 hover:bg-white/10",
                    isSelected && "bg-[#7C3AED] border-[#7C3AED] text-white shadow-[0_0_20px_rgba(124,58,237,0.4)]"
                  )}
                >
                  {subject}
                </motion.button>
              );
            })}
          </motion.div>
        </div>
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
          disabled={selectedSubjects.length === 0}
          className={cn(
            "px-8 py-4 rounded-full font-medium transition-all duration-300 backdrop-blur-md flex items-center gap-2",
            selectedSubjects.length === 0 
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
