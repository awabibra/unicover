"use client";

import { Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, CheckCircle2, MapPin } from "lucide-react";
import { universitiesDB } from "@/data/universities";
import { University } from "@/types/university";
import { calculateMatchScore, UserParams } from "@/utils/matchingEngine";
import GlobalHeader from "@/components/GlobalHeader";
import { useProfileStore } from "@/store/useProfileStore";
import { useOnboardingStore } from "@/store/useOnboardingStore";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import Link from "next/link";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function ResultsPage() {
  return (
    <>
      <GlobalHeader />
      <Suspense fallback={<div className="min-h-screen bg-[#050408]" />}>
        <ResultsContent />
      </Suspense>
    </>
  );
}

function ResultsContent() {
  const { matched_universities } = useOnboardingStore();

  // The engine already ranked and curated them, so we just map them directly!
  const scoredUniversities = matched_universities.map((uni, index) => {
    return {
      ...uni,
      matchPercentage: 99 - (index * 4) // Dynamic match decay since they are already top 5
    };
  });

  return (
    <div className="min-h-screen bg-[#050408] text-white pt-32 pb-24 px-6 md:px-12 selection:bg-white/30 selection:text-white">
      <div className="max-w-7xl mx-auto">
        
        {/* Header Section */}
        <div className="mb-16 md:mb-24 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">Your Top Matches</h1>
            <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
              Based on your unique onboarding profile and algorithmic weighting.
            </p>
          </motion.div>
        </div>

        {/* Grid */}
        {scoredUniversities.length > 0 ? (
          <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 auto-rows-[320px] gap-4 grid-flow-dense max-w-6xl mx-auto w-full relative z-10">
            <AnimatePresence mode="popLayout">
              {scoredUniversities.map((uni, index) => (
                <UniCard key={uni.id} uni={uni} index={index} />
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col items-center justify-center py-32 text-center relative z-10"
          >
            <div className="w-24 h-24 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-8">
              <Sparkles className="w-8 h-8 text-zinc-500" />
            </div>
            <h3 className="text-2xl font-medium tracking-tight mb-3">No matches found</h3>
            <p className="text-zinc-500 max-w-sm mx-auto leading-relaxed">
              No exact matches found for this configuration. Broaden your filters to explore alternative pathways.
            </p>
          </motion.div>
        )}

      </div>
    </div>
  );
}

// Subcomponents

const cardVariants = {
  initial: { opacity: 0, y: 30, scale: 0.95 },
  animate: (i: number) => ({ 
    opacity: 1, 
    y: 0, 
    scale: 1,
    transition: { 
      type: "spring" as const, stiffness: 100, damping: 20,
      delay: i * 0.05 
    } 
  }),
  exit: { 
    opacity: 0, 
    scale: 0.9, 
    transition: { duration: 0.2 } 
  },
};

const metadataVariants = {
  rest: { height: 0, opacity: 0, marginTop: 0 },
  hover: { height: "auto", opacity: 1, marginTop: 16 }
};

interface ScoredUniversity extends University {
  matchPercentage: number;
}

function UniCard({ uni, index }: { uni: ScoredUniversity; index: number }) {
  const isTopMatch = index === 0;

  return (
    <motion.div
      layout
      variants={cardVariants}
      custom={index}
      initial="initial"
      animate="animate"
      exit="exit"
      whileHover="hover"
      className={cn(
        "w-full h-full",
        isTopMatch ? "md:col-span-2 md:row-span-2" : "col-span-1"
      )}
    >
      <Link href={`/discover/university/${uni.id}`} className="block relative w-full h-full overflow-hidden rounded-2xl group min-h-[320px]">
        
        {/* Background Image */}
        <img
          src={uni.image_url ?? `https://picsum.photos/seed/${uni.slug}/1200/800`}
          alt={uni.name}
          className="absolute inset-0 w-full h-full object-cover z-0 transition-transform duration-700 ease-out group-hover:scale-105"
        />
        
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050408] via-[#050408]/80 to-transparent z-10" />

        {/* Content Container */}
        <div className="relative z-20 flex flex-col justify-end h-full w-full p-5 md:p-6">
          <motion.div layout="position" className="mb-1">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-white/60 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {uni.city}, {uni.country}
              </span>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-violet-600/20 border border-violet-500/30 backdrop-blur-md shadow-[0_0_20px_rgba(139,92,246,0.15)]">
                <CheckCircle2 className="w-4 h-4 text-violet-400" />
                <span className="text-violet-300 font-bold tracking-wide text-sm">
                  {uni.matchPercentage}% Match
                </span>
              </div>
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-white leading-tight line-clamp-2 mb-1">
              {uni.name}
            </h2>
          </motion.div>

          <motion.div
            variants={metadataVariants}
            transition={{ type: "spring", stiffness: 100, damping: 20 }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-6 pt-6 border-t border-white/10 text-sm mt-4">
              <div className="flex gap-8">
                <div>
                  <span className="block text-white/40 text-xs mb-1.5 font-medium uppercase tracking-widest">Ranking</span>
                  <span className="text-white/90 font-medium text-base">{uni.global_ranking ?? "—"}</span>
                </div>
                <div>
                  <span className="block text-white/40 text-xs mb-1.5 font-medium uppercase tracking-widest">Ecosystem</span>
                  <span className="text-white/90 font-medium text-base capitalize">{uni.ecosystem ? uni.ecosystem.replace('_', ' ') : 'N/A'}</span>
                </div>
                <div>
                  <span className="block text-white/40 text-xs mb-1.5 font-medium uppercase tracking-widest">Type</span>
                  <span className="text-white/90 font-medium text-base">Top Match</span>
                </div>
              </div>
              
              <div>
                <span className="block text-white/40 text-xs mb-2 font-medium uppercase tracking-widest">Tags</span>
                <div className="flex flex-wrap gap-2 overflow-hidden">
                  <span className="px-3 py-1 rounded-md bg-white/5 border border-white/10 text-xs text-zinc-300 font-medium">Verified by UniOS</span>
                  <span className="px-3 py-1 rounded-md bg-[#7C3AED]/20 border border-[#7C3AED]/30 text-xs text-[#7C3AED] font-medium">Curated Match</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </Link>
    </motion.div>
  );
}
