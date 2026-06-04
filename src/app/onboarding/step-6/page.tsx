"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useOnboardingStore } from "@/store/useOnboardingStore";
import { FundingNeed } from "@/types/university";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const fundingOptions: { id: FundingNeed; title: string; subtext: string }[] = [
  { id: 'FULLY_FUNDED', title: 'Fully Funded', subtext: 'Tuition waived + monthly living stipend needed.' },
  { id: 'ZERO_TUITION', title: 'Zero Tuition', subtext: 'Tuition waived, but I can fund my own living costs.' },
  { id: 'STRICT', title: 'Strict Budget', subtext: '< €5,000 per year total.' },
  { id: 'MODERATE', title: 'Moderate Budget', subtext: '< €15,000 per year total.' }
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
};

export default function OnboardingStep5() {
  const router = useRouter();
  const fundingNeed = useOnboardingStore((state) => state.funding_need);
  const setFundingNeed = useOnboardingStore((state) => state.setFundingNeed);

  const handleSelect = (id: FundingNeed) => {
    setFundingNeed(id);
  };

  const handleContinue = () => {
    if (!fundingNeed) return;
    router.push('/onboarding/step-7');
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
          className="text-4xl md:text-5xl font-bold text-white mb-16 tracking-tight"
        >
          Establish your financial reality.
        </motion.h1>

        {/* 4-Card Financial Grid */}
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-3xl"
        >
          {fundingOptions.map((option) => {
            const isSelected = fundingNeed === option.id;
            
            return (
              <motion.button
                key={option.id}
                variants={itemVariants}
                onClick={() => handleSelect(option.id)}
                className={cn(
                  "flex flex-col text-left p-6 rounded-2xl border backdrop-blur-md cursor-pointer outline-none transition-all duration-300",
                  isSelected 
                    ? "bg-[#7C3AED]/20 border-[#7C3AED] shadow-[0_0_20px_rgba(124,58,237,0.2)]" 
                    : "bg-white/[0.03] hover:bg-white/10 border-white/10"
                )}
              >
                <h3 className={cn("text-xl font-semibold mb-2 transition-colors", isSelected ? "text-white" : "text-zinc-200")}>
                  {option.title}
                </h3>
                <p className={cn("text-sm transition-colors", isSelected ? "text-indigo-200" : "text-zinc-500")}>
                  {option.subtext}
                </p>
              </motion.button>
            );
          })}
        </motion.div>
      </div>

      {/* Continue Button */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: fundingNeed ? 1 : 0, y: fundingNeed ? 0 : 20 }}
        transition={{ duration: 0.3 }}
        className="fixed bottom-12 left-0 right-0 flex justify-center z-20 pointer-events-none"
      >
        <button
          onClick={handleContinue}
          disabled={!fundingNeed}
          className={cn(
            "px-8 py-4 rounded-full font-medium transition-all duration-300 backdrop-blur-md flex items-center gap-2 pointer-events-auto",
            fundingNeed
              ? "bg-white text-black hover:bg-zinc-200 hover:scale-105 shadow-[0_0_40px_rgba(255,255,255,0.2)]"
              : "bg-white/10 text-white/30 cursor-not-allowed"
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
