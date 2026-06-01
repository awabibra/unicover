"use client";
import { use } from "react";

import { motion } from "framer-motion";
import GlobalHeader from "@/components/GlobalHeader";
import { ArrowRight, MapPin, Building2, CheckCircle2 } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { usePipelineStore } from "@/store/usePipelineStore";
import { universitiesDB } from "@/data/universities";
import { useHydrated } from "@/hooks/useHydrated";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const gridContainerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.4
    }
  }
};

const cardVariants = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 100, damping: 20 } }
};

export default function UniversityDeepDive({ params }: { params: Promise<{ id: string }> }) {
  const { addUniversity, savedUniversities } = usePipelineStore();
  const hydrated = useHydrated();
  const resolvedParams = use(params);

  const university = universitiesDB.find((u) => u.id === resolvedParams.id);

  if (!university) {
    return <div className="text-white text-center pt-32">University not found.</div>;
  }

  // Use a fixed match percentage for now since it's not in the DB
  const matchPercentage = 98;

  const isSaved = hydrated && savedUniversities.some((u) => u.id === university.id);

  const handleAdd = () => {
    addUniversity({
      id: university.id,
      name: university.name,
      image: university.image_url ?? `https://picsum.photos/seed/${university.slug}/1200/800`,
      matchPercentage: matchPercentage,
    });
  };

  return (
    <div className="min-h-screen bg-[#050408] text-white overflow-x-hidden relative pb-32">
      <GlobalHeader />

      {/* Hero Section (Edge-to-Edge) */}
      <section className="h-[60vh] relative w-full flex flex-col justify-end">
        <div className="absolute inset-0 z-0">
          <img 
            src={university.image_url ?? `https://picsum.photos/seed/${university.slug}/1200/800`}
            alt={university.name} 
            className="object-cover w-full h-full"
          />
          {/* Deep inset gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#050408] via-[#050408]/60 to-transparent" />
        </div>

        <div className="relative z-10 w-full max-w-6xl mx-auto px-8 pb-12">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
          >
            <div className="flex items-center gap-2 mb-4">
              <MapPin className="w-4 h-4 text-zinc-400" />
              <span className="text-zinc-400 tracking-widest uppercase text-sm font-semibold">
                {university.city}, {university.country}
              </span>
            </div>
            
            <div className="flex flex-col md:flex-row md:items-center gap-6">
              <h1 className="text-5xl md:text-7xl font-bold text-white tracking-tighter drop-shadow-xl">
                {university.name}
              </h1>
              
              <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-violet-600/20 border border-violet-500/30 backdrop-blur-md shadow-[0_0_30px_rgba(139,92,246,0.2)] self-start md:self-auto mt-2 md:mt-0">
                <CheckCircle2 className="w-5 h-5 text-violet-400" />
                <span className="text-violet-300 font-bold tracking-wide whitespace-nowrap">
                  {matchPercentage}% Match
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Metric Grid (Bento Style Data) */}
      <motion.div 
        variants={gridContainerVariants}
        initial="hidden"
        animate="show"
        className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 p-8 -mt-24 relative z-20"
      >
        {/* Card 1: Acceptance Rate */}
        <motion.div variants={cardVariants} className="bg-white/[0.02] border border-white/5 rounded-3xl p-8 backdrop-blur-xl shadow-2xl flex flex-col justify-between group hover:bg-white/[0.04] transition-colors duration-500">
          <div className="text-zinc-400 text-sm font-medium tracking-widest uppercase mb-8 flex items-center gap-2">
            <Building2 className="w-4 h-4" />
            Acceptance Rate
          </div>
          <div>
            <div className="text-6xl md:text-7xl font-bold tracking-tighter text-white mb-2 group-hover:scale-105 transition-transform duration-500 origin-left">
              {university.acceptance_rate ?? "—"}%
            </div>
            <div className="text-violet-400 font-semibold tracking-tight text-lg">Highly Selective</div>
          </div>
        </motion.div>

        {/* Card 2: Annual Tuition */}
        <motion.div variants={cardVariants} className="bg-white/[0.02] border border-white/5 rounded-3xl p-8 backdrop-blur-xl shadow-2xl flex flex-col justify-between group hover:bg-white/[0.04] transition-colors duration-500">
          <div className="text-zinc-400 text-sm font-medium tracking-widest uppercase mb-8">
            Annual Tuition
          </div>
          <div>
            <div className="text-5xl md:text-6xl font-bold tracking-tighter text-white mb-2 group-hover:scale-105 transition-transform duration-500 origin-left">
              {university.annual_tuition_eur === 0 ? "Free" : `€${(university.annual_tuition_eur ?? 0).toLocaleString()} / yr`}
            </div>
            <div className="text-zinc-500 font-semibold tracking-tight text-lg">Private Institution</div>
          </div>
        </motion.div>

        {/* Card 3: Core Strengths */}
        <motion.div variants={cardVariants} className="bg-white/[0.02] border border-white/5 rounded-3xl p-8 backdrop-blur-xl shadow-2xl flex flex-col group hover:bg-white/[0.04] transition-colors duration-500">
          <div className="text-zinc-400 text-sm font-medium tracking-widest uppercase mb-6">
            Core Strengths
          </div>
          <div className="flex flex-wrap gap-2 mt-auto">
            {university.core_disciplines.map((tag) => (
              <span key={tag} className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-sm text-zinc-300 font-medium hover:bg-white/10 hover:text-white transition-colors cursor-default">
                {tag}
              </span>
            ))}
          </div>
        </motion.div>
      </motion.div>

      {/* Action Bar (Sticky Bottom) */}
      <motion.div 
        initial={{ opacity: 0, y: 50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 0.8, duration: 0.6, type: "spring" as const, stiffness: 100 }}
        className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-6"
      >
        <div className="p-2 rounded-[2.5rem] bg-black/60 backdrop-blur-2xl border border-white/10 shadow-[0_20px_40px_rgba(0,0,0,0.8)] flex items-center justify-between">
          <button 
            onClick={handleAdd}
            disabled={isSaved}
            className={cn(
              "w-full flex items-center justify-center gap-2 px-8 py-4 rounded-full font-bold tracking-wide transition-all",
              isSaved 
                ? "bg-violet-600 text-white cursor-not-allowed" 
                : "bg-white text-black hover:scale-[1.02] shadow-[0_0_30px_rgba(255,255,255,0.15)] active:scale-95 cursor-pointer"
            )}
          >
            {isSaved ? "Added to Pipeline" : "Add to Pipeline"}
            {!isSaved && <ArrowRight className="w-5 h-5" />}
          </button>
        </div>
      </motion.div>

    </div>
  );
}
