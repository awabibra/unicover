"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, CheckCircle, Search } from "lucide-react";
import GlobalHeader from "../../components/GlobalHeader";
import Link from "next/link";
import { usePipelineStore, type University } from "@/store/usePipelineStore";
import { useHydrated } from "@/hooks/useHydrated";
import { createClient } from "@supabase/supabase-js";
import type { FullUniversityPin } from "@/types/university";
import WishlistDetailModal from "./components/WishlistDetailModal";

const supabaseAnon = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""
);

// Dynamic, asymmetrical layout generator for a premium editorial feel
const getCreativeSpan = (index: number, total: number) => {
  if (total === 1) return "col-span-12 aspect-[16/9] md:aspect-[21/9]"; // Massive hero
  if (total === 2) return "col-span-12 md:col-span-6 aspect-[4/3] md:aspect-[16/10]"; // 50/50 split
  
  const pattern = index % 6;
  switch (pattern) {
    case 0: return "col-span-12 md:col-span-8 min-h-[500px]"; // Huge landscape
    case 1: return "col-span-12 md:col-span-4 min-h-[500px]"; // Tall portrait
    case 2: return "col-span-12 md:col-span-4 min-h-[500px]"; // Tall portrait
    case 3: return "col-span-12 md:col-span-8 min-h-[500px]"; // Huge landscape reversed
    case 4: return "col-span-12 md:col-span-6 min-h-[500px]"; // Even split
    case 5: return "col-span-12 md:col-span-6 min-h-[500px]"; // Even split
    default: return "col-span-12 md:col-span-4 min-h-[500px]";
  }
};

// SVG Background Component
const MountainBackground = () => (
  <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-black">
    {/* Base TradingView Black */}
    <div className="absolute inset-0 bg-[#000000]" />
    
    {/* Floating Orbs */}
    <motion.div 
      animate={{ 
        x: [-200, 200, -200], 
        y: [-100, 100, -100], 
        scale: [1, 1.2, 1] 
      }} 
      transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
      className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-violet-600/10 rounded-full blur-[120px] mix-blend-screen"
    />
    <motion.div 
      animate={{ 
        x: [200, -200, 200], 
        y: [100, -100, 100],
        scale: [1, 1.5, 1]
      }} 
      transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
      className="absolute bottom-[-10%] right-[-10%] w-[60vw] h-[60vw] bg-purple-900/10 rounded-full blur-[150px] mix-blend-screen"
    />

    {/* Linear Purple Mountain SVG Vectors */}
    <div className="absolute inset-0 opacity-40">
      <svg className="w-full h-full" viewBox="0 0 1440 800" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="grad1" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#4c1d95" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="grad2" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0" />
            <stop offset="50%" stopColor="#c4b5fd" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
          </linearGradient>
        </defs>
        
        {/* Layer 1 (Back Mountain) */}
        <path d="M0,800 L0,500 L200,450 L400,600 L700,300 L1000,550 L1200,400 L1440,600 L1440,800 Z" fill="url(#grad1)" />
        <path d="M0,500 L200,450 L400,600 L700,300 L1000,550 L1200,400 L1440,600" fill="none" stroke="url(#lineGrad)" strokeWidth="2" />
        
        {/* Layer 2 (Front Mountain) */}
        <path d="M0,800 L0,650 L250,550 L500,700 L800,450 L1100,650 L1300,550 L1440,750 L1440,800 Z" fill="url(#grad2)" />
        <path d="M0,650 L250,550 L500,700 L800,450 L1100,650 L1300,550 L1440,750" fill="none" stroke="url(#lineGrad)" strokeWidth="1.5" />
      </svg>
    </div>
  </div>
);

export default function DashboardPage() {
  const { savedUniversities } = usePipelineStore();
  const hydrated = useHydrated();
  
  const [fullData, setFullData] = useState<FullUniversityPin[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedUni, setSelectedUni] = useState<FullUniversityPin | null>(null);

  useEffect(() => {
    if (!hydrated || savedUniversities.length === 0) return;

    const fetchFullData = async () => {
      setLoading(true);
      const ids = savedUniversities.map((u) => u.id);
      
      const { data, error } = await supabaseAnon
        .from('universities')
        .select('id, slug, name, city, country, lat, lng, ecosystem, image_url, global_ranking, university_profiles(*), programs(tuition_domestic, tuition_international, core_disciplines, admission_requirements)')
        .in('id', ids);

      if (data) {
        const normalized = data.map(uni => {
          const allDisciplines = uni.programs?.flatMap((p: any) => p.core_disciplines) || [];
          const minTuition = uni.programs?.length ? Math.min(...uni.programs.map((p: any) => p.tuition_international || p.tuition_domestic || 0).filter((t: number) => t > 0)) : 0;
          return {
            ...uni,
            overview_description: uni.university_profiles?.overview_description,
            atmosphere: uni.university_profiles?.atmosphere,
            requirements_summary: uni.university_profiles?.requirements_summary,
            known_for: uni.university_profiles?.known_for || [],
            pros: uni.university_profiles?.pros || [],
            cons: uni.university_profiles?.cons || [],
            student_sentiment_score: uni.university_profiles?.student_sentiment_score,
            cost_of_living_summary: uni.university_profiles?.cost_of_living_summary,
            student_quotes: uni.university_profiles?.student_quotes || [],
            core_disciplines: Array.from(new Set(allDisciplines)),
            annual_tuition_eur: minTuition === Infinity ? null : minTuition,
            programs: uni.programs,
            acceptance_rate: null,
            rigor: 'unknown'
          }
        });
        
        // Sort to match the order in savedUniversities (by match percentage)
        const sorted = normalized.sort((a, b) => {
          const aSaved = savedUniversities.find(s => s.id === a.id);
          const bSaved = savedUniversities.find(s => s.id === b.id);
          return (bSaved?.matchPercentage || 0) - (aSaved?.matchPercentage || 0);
        });
        
        setFullData(sorted as FullUniversityPin[]);
      }
      setLoading(false);
    };

    fetchFullData();
  }, [hydrated, savedUniversities]);

  if (!hydrated) return null;

  return (
    <div className="min-h-screen text-white pt-32 relative overflow-x-hidden" style={{ fontFamily: 'var(--font-geist-sans)' }}>
      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        @keyframes float {
          0% { transform: translateY(0px); }
          100% { transform: translateY(-15px); }
        }
      `}</style>
      <MountainBackground />
      <GlobalHeader />
      
      <div className="relative z-10 px-8 max-w-7xl mx-auto pb-20">
        <header className="pb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-white/5 mb-12">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <h1 className="text-6xl md:text-7xl font-black tracking-tighter mb-4 text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-200 to-zinc-500 drop-shadow-[0_0_40px_rgba(255,255,255,0.2)]">
              Your Wishlist
            </h1>
            <p className="text-zinc-400 text-xl font-medium tracking-wide">
              The universities you've saved, enriched with complete intelligence.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
          >
            <Link 
              href="/discover/results" 
              className="group relative px-8 py-4 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold backdrop-blur-xl transition-all flex items-center gap-3 text-sm shadow-[0_0_20px_rgba(255,255,255,0.05)] hover:shadow-[0_0_40px_rgba(139,92,246,0.3)] hover:border-violet-500/50"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-violet-600/20 to-fuchsia-600/20 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <Search size={18} className="relative z-10" />
              <span className="relative z-10">Explore Universities</span>
            </Link>
          </motion.div>
        </header>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-32">
            <div className="w-16 h-16 rounded-full border-4 border-t-transparent border-violet-500 animate-spin shadow-[0_0_30px_rgba(139,92,246,0.5)]" />
            <p className="mt-6 text-zinc-500 font-bold tracking-widest uppercase animate-pulse">Hydrating Intelligence Data...</p>
          </div>
        ) : savedUniversities.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-32 border border-white/5 bg-white/[0.02] backdrop-blur-2xl rounded-[40px]"
          >
            <p className="text-3xl text-zinc-400 font-black mb-8 tracking-tight">Your pipeline is empty.</p>
            <Link href="/discover/results" className="px-10 py-5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white font-black tracking-widest uppercase shadow-[0_0_40px_rgba(139,92,246,0.4)] hover:shadow-[0_0_60px_rgba(139,92,246,0.6)] transition-all hover:scale-105 active:scale-95">
              Discover Universities
            </Link>
          </motion.div>
        ) : (
          <motion.div
            initial="hidden"
            animate="show"
            variants={{
              hidden: { opacity: 0 },
              show: { opacity: 1, transition: { staggerChildren: 0.15 } },
            }}
            className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8"
          >
            {savedUniversities.map((uniStoreData, idx) => {
              const fullUniData = fullData.find(d => d.id === uniStoreData.id);
              return (
                <UniversityCard 
                  key={uniStoreData.id} 
                  uni={uniStoreData} 
                  fullData={fullUniData}
                  index={idx}
                  total={savedUniversities.length}
                  onClick={() => fullUniData && setSelectedUni(fullUniData)}
                />
              )
            })}
          </motion.div>
        )}
      </div>

      <AnimatePresence>
        {selectedUni && (
          <WishlistDetailModal 
            university={selectedUni} 
            onClose={() => setSelectedUni(null)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function UniversityCard({ uni, fullData, index, total, onClick }: { uni: University, fullData: FullUniversityPin | undefined, index: number, total: number, onClick: () => void }) {
  const spanClasses = getCreativeSpan(index, total);
  const { removeUniversity } = usePipelineStore();
  
  const quotes = fullData?.student_quotes || [];
  const isNarrow = spanClasses.includes('md:col-span-4');
  const quotesToUse = quotes.slice(0, isNarrow ? 2 : 3);

  const wideBubbleStyles = [
    { pos: "top-[-8%] right-[15%] max-w-[40%]", style: "bg-white text-zinc-900 shadow-[0_15px_30px_rgba(0,0,0,0.5)] rotate-[-2deg]", avatar: "bg-violet-500 text-white" },
    { pos: "top-[18%] right-[-2%] max-w-[38%]", style: "bg-violet-600 text-white shadow-[0_15px_30px_rgba(139,92,246,0.4)] rotate-[3deg]", avatar: "bg-black text-white" },
    { pos: "top-[42%] right-[10%] max-w-[38%]", style: "bg-emerald-400 text-black shadow-[0_15px_30px_rgba(16,185,129,0.4)] rotate-[-4deg]", avatar: "bg-white text-black" }
  ];

  const narrowBubbleStyles = [
    { pos: "top-[-5%] right-[2%] w-[85%]", style: "bg-white text-zinc-900 shadow-[0_15px_30px_rgba(0,0,0,0.5)] rotate-[-2deg]", avatar: "bg-violet-500 text-white" },
    { pos: "top-[30%] right-[-4%] w-[85%]", style: "bg-violet-600 text-white shadow-[0_15px_30px_rgba(139,92,246,0.4)] rotate-[3deg]", avatar: "bg-black text-white" }
  ];

  const activeStyles = isNarrow ? narrowBubbleStyles : wideBubbleStyles;

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 40, scale: 0.95 },
        show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 200, damping: 20 } },
      }}
      onClick={onClick}
      className={`relative rounded-[32px] group cursor-pointer bg-black/50 border border-white/10 backdrop-blur-md ${spanClasses}`}
      whileHover={{ scale: 1.02, zIndex: 50 }}
      whileTap={{ scale: 0.98 }}
    >
      {/* Dynamic Glow Border Effect */}
      <div className="absolute inset-0 rounded-[32px] border-2 border-transparent group-hover:border-violet-500/50 transition-colors duration-500 z-30 pointer-events-none" />

      {/* Premium Dark Gradient Background replacing Image */}
      <div className="absolute inset-0 bg-gradient-to-br from-zinc-950 via-[#050505] to-zinc-900 z-0 rounded-[32px] overflow-hidden" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-violet-600/20 via-transparent to-transparent z-0 rounded-[32px] overflow-hidden pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-fuchsia-600/20 via-transparent to-transparent z-0 rounded-[32px] overflow-hidden pointer-events-none" />

      {/* Floating Student Reviews */}
      {quotesToUse.length > 0 && (
        <div className="absolute inset-0 pointer-events-none z-40 transition-opacity duration-700">
          {quotesToUse.map((q, i) => {
            const styleObj = activeStyles[i] || activeStyles[0];
            const firstSentence = q.summary.split('.')[0] + '.';
            return (
              <motion.div 
                key={i}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.08, zIndex: 60 }}
                className={`absolute p-3 rounded-2xl backdrop-blur-xl transition-all duration-500 pointer-events-auto ${styleObj.pos} ${styleObj.style}`}
                style={{
                  transformOrigin: "center",
                  animation: `float ${6 + i * 2}s ease-in-out infinite alternate`
                }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center shadow-md ${styleObj.avatar}`}>
                    <span className="text-[9px] font-black">S</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[9px] font-black uppercase tracking-widest leading-tight">Verified</span>
                    <span className="opacity-70 text-[8px] font-black uppercase tracking-widest leading-none">{q.theme}</span>
                  </div>
                </div>
                <p className="text-[11px] font-bold leading-[1.4]">{firstSentence}</p>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* Holographic Glare overlay */}
      <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/10 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 z-20 pointer-events-none translate-x-[-100%] group-hover:animate-[shimmer_2s_infinite] rounded-[32px] overflow-hidden" />

      {/* Heavy Vignette/Gradient for text legibility */}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-90 transition-opacity duration-500 group-hover:opacity-100 z-20 rounded-[32px] overflow-hidden pointer-events-none" />

      {/* Content */}
      <div className="absolute inset-0 p-8 md:p-12 flex flex-col justify-end z-30">
        <h2 className={`font-black tracking-tighter text-white mb-6 drop-shadow-2xl leading-[1.05] transition-transform duration-500 group-hover:-translate-y-2 ${isNarrow ? 'text-3xl md:text-4xl w-[90%]' : 'text-4xl md:text-5xl lg:text-6xl w-3/4'}`}>
          {uni.name}
        </h2>
        <div className="flex items-center justify-between transition-transform duration-500 group-hover:-translate-y-2">
          <span
            className={`px-6 py-2.5 rounded-full text-[15px] font-black tracking-widest uppercase border backdrop-blur-2xl shadow-2xl
              ${
                uni.matchPercentage >= 90
                  ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                  : uni.matchPercentage >= 75
                  ? "bg-violet-500/20 text-violet-400 border-violet-500/40"
                  : "bg-zinc-500/20 text-zinc-300 border-zinc-500/40"
              }
            `}
          >
            {uni.matchPercentage}% Match
          </span>
          
          <button 
            onClick={(e) => {
              e.stopPropagation();
              removeUniversity(uni.id);
            }}
            className="w-14 h-14 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white/50 hover:bg-red-500/20 hover:text-red-400 hover:border-red-500/50 transition-all backdrop-blur-xl"
          >
            <Trash2 size={24} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
