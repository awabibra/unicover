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

const regions = [
  { id: "Europe", label: "Europe", image: "https://images.unsplash.com/photo-1499856871958-5b9627545d1a?auto=format&fit=crop&q=80&w=800" },
  { id: "United Kingdom", label: "United Kingdom", image: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&q=80&w=800" },
  { id: "North America", label: "North America", image: "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&q=80&w=800" },
  { id: "Middle East & Asia", label: "Middle East & Asia", image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&q=80&w=800" },
  { id: "Africa", label: "Africa", image: "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&q=80&w=800" },
  { id: "Open to Anywhere", label: "Open to Anywhere", image: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=800" }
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
  hidden: { opacity: 0, y: 20 },
  show: { 
    opacity: 1, 
    y: 0,
    transition: {
      type: "spring" as const,
      stiffness: 300,
      damping: 24
    }
  }
};

export default function OnboardingStep3() {
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const router = useRouter();
  const setTargetRegions = useOnboardingStore((state) => state.setTargetRegions);

  const toggleRegion = (id: string) => {
    if (id === "Open to Anywhere") {
      if (selectedRegions.includes("Open to Anywhere")) {
        setSelectedRegions([]);
      } else {
        setSelectedRegions(["Open to Anywhere"]);
      }
      return;
    }

    setSelectedRegions(prev => {
      const withoutAnywhere = prev.filter(r => r !== "Open to Anywhere");
      if (withoutAnywhere.includes(id)) {
        return withoutAnywhere.filter(r => r !== id);
      }
      return [...withoutAnywhere, id];
    });
  };

  const handleContinue = () => {
    if (selectedRegions.length === 0) return;
    setTargetRegions(selectedRegions);
    router.push('/onboarding/step-6');
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen bg-[#0A0A0A] text-zinc-400 flex flex-col items-center justify-center p-6 relative overflow-hidden"
    >
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#7C3AED]/5 rounded-full blur-[150px] pointer-events-none" />

      <div className="text-center mb-12 z-10 w-full max-w-5xl mx-auto flex flex-col items-center mt-8">
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="text-4xl md:text-5xl font-bold text-white mb-6 tracking-tight"
        >
          Where in the world are you open to?
        </motion.h1>
        
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full mt-8"
        >
          {regions.map((region) => {
            const isSelected = selectedRegions.includes(region.id);
            
            return (
              <motion.div
                key={region.id}
                variants={itemVariants}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => toggleRegion(region.id)}
                className={cn(
                  "relative h-48 rounded-2xl overflow-hidden cursor-pointer group transition-all duration-300",
                  isSelected ? "ring-2 ring-[#7C3AED] ring-offset-4 ring-offset-[#0A0A0A]" : "hover:ring-1 hover:ring-white/30"
                )}
              >
                {/* Background Image */}
                <div 
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
                  style={{ backgroundImage: `url(${region.image})` }}
                />
                
                {/* Overlays */}
                <div className={cn(
                  "absolute inset-0 transition-colors duration-300",
                  isSelected 
                    ? "bg-[#7C3AED]/40 mix-blend-multiply" 
                    : "bg-black/60 group-hover:bg-black/40"
                )} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                
                {/* Content */}
                <div className="absolute inset-0 p-6 flex flex-col justify-end">
                  <h3 className="text-xl font-semibold text-white tracking-tight">
                    {region.label}
                  </h3>
                  
                  {/* Selected Indicator */}
                  <div className={cn(
                    "absolute top-4 right-4 w-6 h-6 rounded-full border flex items-center justify-center transition-all duration-300",
                    isSelected 
                      ? "bg-[#7C3AED] border-[#7C3AED]" 
                      : "border-white/30 bg-black/20 backdrop-blur-md"
                  )}>
                    {isSelected && (
                      <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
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
          disabled={selectedRegions.length === 0}
          className={cn(
            "px-8 py-4 rounded-full font-medium transition-all duration-300 backdrop-blur-md flex items-center gap-2",
            selectedRegions.length === 0 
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
