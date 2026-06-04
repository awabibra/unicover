"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useClerk } from "@clerk/nextjs";
import { useOnboardingStore } from "@/store/useOnboardingStore";
import { calculateMatches } from "@/app/actions/matchEngine";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function OnboardingStep8() {
  const [dealbreakers, setLocalDealbreakers] = useState<string>("");
  const [isInitializing, setIsInitializing] = useState(false);
  const router = useRouter();
  const { openSignUp } = useClerk();
  const setDealbreakers = useOnboardingStore((state) => state.setDealbreakers);
  const setMatchedUniversities = useOnboardingStore((state) => state.setMatchedUniversities);

  const handleInitialize = async () => {
    // 1. Save to store
    setDealbreakers(dealbreakers);
    
    // 2. Trigger Labor Illusion state
    setIsInitializing(true);
    
    // Get full current profile from Zustand
    const profile = useOnboardingStore.getState();
    // Temporarily update dealbreakers in the payload directly since setState is async in effect
    const searchProfile = { ...profile, dealbreakers };

    try {
      // 3. Await match engine & ensure exactly 2s delay for labor illusion
      const [matches] = await Promise.all([
        calculateMatches(searchProfile),
        new Promise(resolve => setTimeout(resolve, 2000))
      ]);
      
      // 4. Save matches
      setMatchedUniversities(matches);
      
      // 5. Route directly to results page
      setIsInitializing(false);
      router.push('/discover/results');
    } catch (error) {
      console.error('Failed to initialize engine', error);
      setIsInitializing(false);
    }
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

      <div className="text-center mb-12 z-10 w-full max-w-2xl mx-auto flex flex-col items-center">
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="text-4xl md:text-5xl font-bold text-white mb-6 tracking-tight"
        >
          What would make you say absolutely no?
        </motion.h1>
        
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut", delay: 0.1 }}
          className="text-zinc-500 text-lg mb-12"
        >
          (Optional) Dealbreakers to filter out from your results.
        </motion.p>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut", delay: 0.2 }}
          className="w-full relative"
        >
          <textarea
            value={dealbreakers}
            onChange={(e) => setLocalDealbreakers(e.target.value)}
            placeholder="e.g., I hate cold weather, must be in a major city, need a strong tech scene..."
            className="w-full h-48 bg-[#111111] text-white placeholder-zinc-600 rounded-2xl p-6 text-lg border border-white/10 outline-none transition-all duration-300 focus:border-[#7C3AED] focus:shadow-[0_0_30px_rgba(124,58,237,0.15)] resize-none"
          />
        </motion.div>
      </div>

      {/* Initialize Engine Button */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="fixed bottom-12 left-0 right-0 flex justify-center z-20"
      >
        <button
          onClick={handleInitialize}
          disabled={isInitializing}
          className={cn(
            "px-8 py-4 rounded-full font-medium transition-all duration-300 backdrop-blur-md flex items-center gap-3 overflow-hidden relative",
            isInitializing 
              ? "bg-[#7C3AED] text-white shadow-[0_0_40px_rgba(124,58,237,0.4)] scale-105" 
              : "bg-white text-black hover:bg-zinc-200 hover:scale-105 shadow-[0_0_40px_rgba(255,255,255,0.2)]"
          )}
        >
          {isInitializing ? (
            <>
              {/* Spinner */}
              <svg className="animate-spin -ml-1 mr-1 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Analyzing global datasets...
            </>
          ) : (
            <>
              Initialize Engine ✧
            </>
          )}
          
          {/* Shimmer effect when initializing */}
          {isInitializing && (
            <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          )}
        </button>
      </motion.div>
    </motion.div>
  );
}
