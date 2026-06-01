"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useOnboardingStore } from "@/store/useOnboardingStore";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const REGION_COSTS: Record<string, number> = {
  "Europe": 1200,
  "United Kingdom": 1400,
  "North America": 1500,
  "Middle East & Asia": 1000,
  "Africa": 800,
  "Open to Anywhere": 1200
};

export default function OnboardingStep4() {
  const [tuition, setTuition] = useState<number>(15000);
  const [living, setLiving] = useState<number>(1200);
  
  const router = useRouter();
  const targetRegions = useOnboardingStore((state) => state.target_regions);
  const setMaxAnnualTuition = useOnboardingStore((state) => state.setMaxAnnualTuition);
  const setMaxMonthlyLiving = useOnboardingStore((state) => state.setMaxMonthlyLiving);

  const averageLivingCost = useMemo(() => {
    if (!targetRegions || targetRegions.length === 0) return null;
    const total = targetRegions.reduce((sum, region) => sum + (REGION_COSTS[region] || 1200), 0);
    return total / targetRegions.length;
  }, [targetRegions]);

  const handleContinue = () => {
    setMaxAnnualTuition(tuition);
    setMaxMonthlyLiving(living);
    router.push('/onboarding/step-5');
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IE', { 
      style: 'currency', 
      currency: 'EUR', 
      maximumFractionDigits: 0 
    }).format(value);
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

        {/* Annual Tuition Slider */}
        <div className="w-full max-w-md mb-16">
          <div className="flex flex-col items-center mb-6">
            <span className="text-sm text-zinc-500 uppercase tracking-widest mb-2 font-medium">Max Annual Tuition</span>
            <motion.span 
              key={tuition}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-5xl font-light text-white tracking-tighter"
            >
              {tuition === 50000 ? "€50,000+/yr" : `${formatCurrency(tuition)}/yr`}
            </motion.span>
          </div>
          
          <input
            type="range"
            min={0}
            max={50000}
            step={1000}
            value={tuition}
            onChange={(e) => setTuition(parseInt(e.target.value))}
            className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer outline-none accent-[#7C3AED]"
            style={{
              background: `linear-gradient(to right, #7C3AED ${((tuition) / 50000) * 100}%, rgba(255,255,255,0.1) ${((tuition) / 50000) * 100}%)`
            }}
          />
          <div className="flex justify-between w-full mt-3 text-xs text-zinc-600 font-medium">
            <span>€0</span>
            <span>€50,000+</span>
          </div>
        </div>

        {/* Monthly Living Slider */}
        <div className="w-full max-w-md">
          <div className="flex flex-col items-center mb-6">
            <span className="text-sm text-zinc-500 uppercase tracking-widest mb-2 font-medium">Max Monthly Living</span>
            <motion.span 
              key={living}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-5xl font-light text-white tracking-tighter"
            >
              {`${formatCurrency(living)}/mo`}
            </motion.span>
          </div>
          
          <div className="relative w-full h-1">
            <input
              type="range"
              min={500}
              max={3000}
              step={100}
              value={living}
              onChange={(e) => setLiving(parseInt(e.target.value))}
              className="absolute inset-0 w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer outline-none accent-[#7C3AED] z-10 bg-transparent"
              style={{
                background: `linear-gradient(to right, #7C3AED ${((living - 500) / (3000 - 500)) * 100}%, rgba(255,255,255,0.1) ${((living - 500) / (3000 - 500)) * 100}%)`
              }}
            />
            
            {/* Dynamic Baseline Marker */}
            {averageLivingCost !== null && (
              <div 
                className="absolute top-1/2 -translate-y-1/2 w-[2px] h-3 bg-[#6B7280] pointer-events-none z-20"
                style={{
                  left: `${((Math.max(500, Math.min(3000, averageLivingCost)) - 500) / 2500) * 100}%`
                }}
                title={`Average cost for selected regions: ${formatCurrency(averageLivingCost)}/mo`}
              />
            )}
          </div>
          <div className="flex justify-between w-full mt-3 text-xs text-zinc-600 font-medium">
            <span>€500</span>
            <span>€3,000</span>
          </div>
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
          className="px-8 py-4 rounded-full font-medium transition-all duration-300 backdrop-blur-md flex items-center gap-2 bg-white text-black hover:bg-zinc-200 hover:scale-105 shadow-[0_0_40px_rgba(255,255,255,0.2)]"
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
