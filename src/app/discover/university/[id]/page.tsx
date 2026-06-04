"use client";
import { use, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import GlobalHeader from "@/components/GlobalHeader";
import { ArrowRight, MapPin, Building2, CheckCircle2, ChevronRight, Star, Heart, TrendingUp, BookOpen, Euro, Scale, Shield, Users, Globe2 } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { usePipelineStore } from "@/store/usePipelineStore";
import { useHydrated } from "@/hooks/useHydrated";
import { useSupabase } from "@/hooks/useSupabase";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const tabs = [
  "Overview", "Student Life", "Academics", "Career & Outcomes", "Costs", "Pros & Cons"
];

export default function UniversityDeepDive({ params }: { params: Promise<{ id: string }> }) {
  const { addUniversity, savedUniversities } = usePipelineStore();
  const hydrated = useHydrated();
  const resolvedParams = use(params);
  const { supabase, isLoading: isSupabaseLoading } = useSupabase();

  const university = universitiesDB.find((u) => u.id === resolvedParams.id);

  const [activeTab, setActiveTab] = useState(tabs[0]);
  const [profile, setProfile] = useState<any>(null);
  const [sources, setSources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!university || !supabase) return;
    async function fetchIntelligence() {
      try {
        const { data: profData } = await supabase!
          .from('university_profiles')
          .select('*')
          .eq('university_id', university!.id)
          .single();
        
        const { data: srcData } = await supabase!
          .from('university_sources')
          .select('*')
          .eq('university_id', university!.id);

        setProfile(profData || {});
        setSources(srcData || []);
      } catch (err) {
        console.error("Failed to load intelligence:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchIntelligence();
  }, [university, supabase]);

  if (!university) {
    return <div className="text-white text-center pt-32 font-bold text-xl">University not found.</div>;
  }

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

  const renderTabContent = () => {
    if (loading) return <div className="py-20 text-center text-zinc-500 animate-pulse font-medium">Analyzing Intelligence Data...</div>;

    switch (activeTab) {
      case "Overview":
        return (
          <div className="space-y-12">
            <div>
              <h3 className="text-xl font-bold text-white mb-4">About</h3>
              <p className="text-zinc-400 leading-relaxed text-lg">{profile.overview_description || "Information currently being indexed."}</p>
            </div>
            {profile.history_background && (
              <div>
                <h3 className="text-xl font-bold text-white mb-4">History & Background</h3>
                <p className="text-zinc-400 leading-relaxed text-lg">{profile.history_background}</p>
              </div>
            )}
            {profile.known_for && profile.known_for.length > 0 && (
              <div>
                <h3 className="text-xl font-bold text-white mb-4">Known For</h3>
                <div className="flex flex-wrap gap-3">
                  {profile.known_for.map((item: string, idx: number) => (
                    <span key={idx} className="px-4 py-2 rounded-xl bg-[#7C3AED]/10 text-[#7C3AED] border border-[#7C3AED]/20 font-medium">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {profile.reputation_summary && (
              <div>
                <h3 className="text-xl font-bold text-white mb-4">Global Reputation</h3>
                <p className="text-zinc-400 leading-relaxed text-lg">{profile.reputation_summary}</p>
              </div>
            )}
          </div>
        );
      case "Student Life":
        return (
          <div className="space-y-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-white/[0.02] border border-white/5 p-8 rounded-3xl backdrop-blur-sm">
                <div className="flex items-center gap-3 mb-4">
                  <Users className="text-violet-400 w-6 h-6" />
                  <h3 className="text-xl font-bold text-white">Atmosphere</h3>
                </div>
                <p className="text-zinc-400 leading-relaxed">{profile.atmosphere || "No data available."}</p>
              </div>
              <div className="bg-white/[0.02] border border-white/5 p-8 rounded-3xl backdrop-blur-sm">
                <div className="flex items-center gap-3 mb-4">
                  <Globe2 className="text-violet-400 w-6 h-6" />
                  <h3 className="text-xl font-bold text-white">Student Life</h3>
                </div>
                <p className="text-zinc-400 leading-relaxed">{profile.student_life || "No data available."}</p>
              </div>
            </div>

            {profile.student_sentiment_score && (
              <div className="bg-gradient-to-br from-violet-500/10 to-transparent border border-violet-500/20 p-8 rounded-3xl">
                <h3 className="text-xl font-bold text-white mb-2">Student Sentiment Score</h3>
                <div className="flex items-end gap-4">
                  <span className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-purple-600">{profile.student_sentiment_score}</span>
                  <span className="text-zinc-500 text-lg mb-2 font-medium">/ 100 based on community analysis</span>
                </div>
              </div>
            )}

            {profile.student_quotes && profile.student_quotes.length > 0 && (
              <div>
                <h3 className="text-xl font-bold text-white mb-6">What Students Say</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {profile.student_quotes.map((quote: any, idx: number) => (
                    <div key={idx} className="p-6 rounded-2xl bg-white/[0.02] border border-white/5 relative">
                      <div className="text-xs font-bold text-violet-400 uppercase tracking-widest mb-3">{quote.theme}</div>
                      <p className="text-zinc-300 italic text-lg leading-relaxed">"{quote.summary}"</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      case "Academics":
        return (
          <div className="space-y-12">
            <div>
              <h3 className="text-xl font-bold text-white mb-4">Academic Experience</h3>
              <p className="text-zinc-400 leading-relaxed text-lg">{profile.academics_summary || "Information currently being indexed."}</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
               {profile.requirements_summary && (
                  <div className="bg-white/[0.02] border border-white/5 p-8 rounded-3xl backdrop-blur-sm">
                    <div className="flex items-center gap-3 mb-4">
                      <BookOpen className="text-violet-400 w-6 h-6" />
                      <h3 className="text-xl font-bold text-white">General Admissions</h3>
                    </div>
                    <p className="text-zinc-400 leading-relaxed">{profile.requirements_summary}</p>
                  </div>
                )}
               {profile.admissions_competitiveness && (
                  <div className="bg-white/[0.02] border border-white/5 p-8 rounded-3xl backdrop-blur-sm">
                    <div className="flex items-center gap-3 mb-4">
                      <Scale className="text-violet-400 w-6 h-6" />
                      <h3 className="text-xl font-bold text-white">Competitiveness</h3>
                    </div>
                    <p className="text-zinc-400 leading-relaxed">{profile.admissions_competitiveness}</p>
                  </div>
                )}
            </div>
          </div>
        );
      case "Career & Outcomes":
         return (
          <div className="space-y-12">
            <div>
              <h3 className="text-xl font-bold text-white mb-4">Employability & Outcomes</h3>
              <p className="text-zinc-400 leading-relaxed text-lg">{profile.career_outcomes || "Information currently being indexed."}</p>
            </div>
          </div>
        );
      case "Costs":
        return (
          <div className="space-y-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-white/[0.02] border border-white/5 p-8 rounded-3xl backdrop-blur-sm">
                <div className="flex items-center gap-3 mb-4">
                  <Euro className="text-violet-400 w-6 h-6" />
                  <h3 className="text-xl font-bold text-white">Cost of Living</h3>
                </div>
                <p className="text-zinc-400 leading-relaxed">{profile.cost_of_living_summary || "No data available."}</p>
              </div>
              <div className="bg-white/[0.02] border border-white/5 p-8 rounded-3xl backdrop-blur-sm">
                <div className="flex items-center gap-3 mb-4">
                  <Building2 className="text-violet-400 w-6 h-6" />
                  <h3 className="text-xl font-bold text-white">Housing Affordability</h3>
                </div>
                <p className="text-zinc-400 leading-relaxed">{profile.housing_affordability || "No data available."}</p>
              </div>
            </div>
          </div>
        );
      case "Pros & Cons":
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-3xl p-8">
              <h3 className="text-xl font-bold text-emerald-400 mb-6 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5" /> Key Advantages
              </h3>
              <ul className="space-y-4">
                {(profile.pros || []).map((pro: string, idx: number) => (
                  <li key={idx} className="flex items-start gap-3">
                    <div className="mt-1 w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                    <span className="text-zinc-300 leading-relaxed">{pro}</span>
                  </li>
                ))}
                {(!profile.pros || profile.pros.length === 0) && <li className="text-zinc-500">No data available</li>}
              </ul>
            </div>
            
            <div className="bg-rose-500/5 border border-rose-500/20 rounded-3xl p-8">
              <h3 className="text-xl font-bold text-rose-400 mb-6 flex items-center gap-2">
                <Shield className="w-5 h-5" /> Potential Drawbacks
              </h3>
              <ul className="space-y-4">
                {(profile.cons || []).map((con: string, idx: number) => (
                  <li key={idx} className="flex items-start gap-3">
                    <div className="mt-1 w-2 h-2 rounded-full bg-rose-400 shrink-0" />
                    <span className="text-zinc-300 leading-relaxed">{con}</span>
                  </li>
                ))}
                 {(!profile.cons || profile.cons.length === 0) && <li className="text-zinc-500">No data available</li>}
              </ul>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#050408] text-white overflow-x-hidden relative pb-40">
      <GlobalHeader />

      {/* Hero Section */}
      <section className="h-[50vh] relative w-full flex flex-col justify-end">
        <div className="absolute inset-0 z-0">
          <img 
            src={university.image_url ?? `https://picsum.photos/seed/${university.slug}/1200/800`}
            alt={university.name} 
            className="object-cover w-full h-full opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050408] via-[#050408]/80 to-transparent" />
        </div>

        <div className="relative z-10 w-full max-w-6xl mx-auto px-8 pb-12">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
          >
            <div className="flex items-center gap-2 mb-4">
              <MapPin className="w-4 h-4 text-violet-400" />
              <span className="text-violet-400 tracking-widest uppercase text-sm font-bold">
                {university.city}, {university.country}
              </span>
            </div>
            
            <div className="flex flex-col md:flex-row md:items-end gap-6 justify-between">
              <div>
                <h1 className="text-5xl md:text-7xl font-bold text-white tracking-tighter drop-shadow-2xl mb-2">
                  {university.name}
                </h1>
                <p className="text-zinc-400 text-lg md:text-xl font-medium max-w-2xl">
                  {university.annual_tuition_eur === 0 ? "Zero Tuition" : `~€${(university.annual_tuition_eur ?? 0).toLocaleString()} / yr`} • {university.acceptance_rate ? `${university.acceptance_rate}% Acceptance` : "Highly Selective"}
                </p>
              </div>
              
              <div className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-violet-600/20 border border-violet-500/30 backdrop-blur-md shadow-[0_0_30px_rgba(139,92,246,0.3)]">
                <CheckCircle2 className="w-5 h-5 text-violet-400" />
                <span className="text-violet-100 font-bold tracking-wide">
                  {matchPercentage}% Match
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Intelligence Tabs Navigation */}
      <div className="sticky top-[72px] z-40 bg-[#050408]/80 backdrop-blur-xl border-b border-white/5 py-4">
        <div className="max-w-6xl mx-auto px-8 flex items-center gap-6 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "whitespace-nowrap px-4 py-2 rounded-full text-sm font-bold transition-all",
                activeTab === tab 
                  ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.2)]" 
                  : "text-zinc-500 hover:text-white hover:bg-white/5"
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Intelligence Content */}
      <main className="max-w-6xl mx-auto px-8 py-16">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            {renderTabContent()}
          </motion.div>
        </AnimatePresence>
        
        {/* Source Citations */}
        {!loading && sources && sources.length > 0 && (
           <div className="mt-24 pt-8 border-t border-white/5">
             <h4 className="text-sm font-bold text-zinc-600 uppercase tracking-widest mb-4">Intelligence Sources</h4>
             <div className="flex flex-wrap gap-2">
               {sources.map((s, idx) => (
                 <span key={idx} className="text-xs px-3 py-1.5 rounded-md bg-white/[0.02] border border-white/5 text-zinc-400 flex items-center gap-2">
                   {s.source_type}: {s.title}
                 </span>
               ))}
             </div>
           </div>
        )}
      </main>

      {/* Action Bar (Sticky Bottom) */}
      <motion.div 
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.6 }}
        className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-6"
      >
        <div className="p-2 rounded-[2.5rem] bg-black/80 backdrop-blur-2xl border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.8)] flex items-center justify-between">
          <button 
            onClick={handleAdd}
            disabled={isSaved}
            className={cn(
              "w-full flex items-center justify-center gap-2 px-8 py-4 rounded-full font-bold tracking-wide transition-all",
              isSaved 
                ? "bg-[#7C3AED] text-white shadow-[0_0_30px_rgba(124,58,237,0.4)]" 
                : "bg-white text-black hover:scale-[1.02] active:scale-95 cursor-pointer"
            )}
          >
            {isSaved ? "Saved to Pipeline" : "Save to Pipeline"}
            {!isSaved && <ArrowRight className="w-5 h-5" />}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
