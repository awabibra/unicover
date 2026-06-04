"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useOnboardingStore } from "@/store/useOnboardingStore";
import { Globe, GraduationCap, MapPin, Target, Wallet, Award, ChevronRight } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import GlobalHeader from "@/components/GlobalHeader";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Background Topography Component
function AmbientBackground() {
  return (
    <div className="fixed inset-0 z-[-1] bg-[#000000] overflow-hidden">
      {/* Core gradient base */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#0a0a0a_0%,#000000_100%)]" />
      
      {/* Topographic Lines using repeating radial gradients to simulate 3D contour depth */}
      <motion.div 
        animate={{ 
          backgroundPosition: ["0% 0%", "10px 20px", "0% 0%"],
          scale: [1, 1.02, 1]
        }}
        transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
        className="absolute inset-[-20%] opacity-30 pointer-events-none"
        style={{
          backgroundImage: `
            repeating-radial-gradient(
              circle at 50% 50%,
              transparent 0,
              transparent 40px,
              rgba(255,255,255,0.06) 41px,
              transparent 42px
            ),
            repeating-radial-gradient(
              circle at 20% 80%,
              transparent 0,
              transparent 60px,
              rgba(255,255,255,0.04) 61px,
              transparent 62px
            ),
            repeating-radial-gradient(
              ellipse at 80% 20%,
              transparent 0,
              transparent 80px,
              rgba(255,255,255,0.05) 81px,
              transparent 82px
            )
          `,
          filter: "blur(0.5px)"
        }}
      />
      
      {/* Subtle bottom edge glow to add immensity without ruining contrast */}
      <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-gradient-to-t from-black via-black/80 to-transparent z-10" />
      <div className="absolute bottom-0 left-1/4 right-1/4 h-1/4 bg-[#7C3AED]/10 blur-[120px] rounded-full pointer-events-none" />
      
      {/* Subtle Noise Overlay */}
      <div className="absolute inset-0 bg-[url('/noise.png')] opacity-[0.03] mix-blend-overlay z-20 pointer-events-none" />
    </div>
  );
}

const mockMatches = [
  {
    name: "TU Munich",
    program: "MSc in Robotics, Cognition, Intelligence",
    location: "Munich, Germany",
    matchScore: 98,
    image: "https://images.unsplash.com/photo-1599580668087-789a71f76088?auto=format&fit=crop&q=80&w=800"
  },
  {
    name: "KAUST",
    program: "MS in Computer Science & AI",
    location: "Thuwal, Saudi Arabia",
    matchScore: 96,
    image: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&q=80&w=800"
  },
  {
    name: "ETH Zurich",
    program: "MSc in Data Science",
    location: "Zurich, Switzerland",
    matchScore: 93,
    image: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&q=80&w=800"
  }
];

export default function PreviewDashboard() {
  const profile = useOnboardingStore();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const isOnboarded = !!profile.degree_level && !!profile.citizenship;
    if (!isOnboarded) {
      router.push("/");
    }
  }, [profile.degree_level, profile.citizenship, router]);

  if (!mounted) return null;

  return (
    <div className="min-h-screen text-gray-200 relative pb-32 selection:bg-[#7C3AED]/40">
      <GlobalHeader 
        containerClassName="fixed top-0 left-0 w-full z-50 px-6 py-4 flex justify-between items-center pointer-events-none backdrop-blur-md bg-black/20 border-b border-white/[0.05]"
      />
      <AmbientBackground />
      
      <main className="max-w-6xl mx-auto px-6 pt-24 relative z-30">
        
        {/* Header Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/40 border border-white/[0.08] text-xs font-medium tracking-widest uppercase text-gray-300 mb-6 backdrop-blur-md shadow-lg shadow-black/50">
            <span className="w-2 h-2 rounded-full bg-[#7C3AED] shadow-[0_0_8px_#7C3AED] animate-pulse" />
            Intelligence Engine Active
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tighter mb-4 text-white">
            Your Applicant <br/> <span className="text-transparent bg-clip-text bg-gradient-to-r from-gray-100 to-gray-500">Signature</span>
          </h1>
          <p className="text-gray-400 text-lg md:text-xl max-w-2xl font-light leading-relaxed">
            We've mathematically encoded your background. Here is how elite institutions see you.
          </p>
        </motion.div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-24">
          
          {/* Box 1: The Identity */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="md:col-span-2 rounded-3xl p-8 backdrop-blur-2xl bg-[#0a0a0a]/80 border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.6)] relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-[0.06] transition-opacity duration-500 pointer-events-none">
              <GraduationCap className="w-48 h-48 text-white" />
            </div>
            <div className="relative z-10 flex flex-col h-full justify-between">
              <div className="text-xs uppercase tracking-widest text-gray-500 font-semibold mb-8">The Identity</div>
              <div>
                <h2 className="text-4xl md:text-5xl font-light text-white mb-2 leading-tight">
                  {profile.degree_level || "Bachelor's"} in
                </h2>
                <h3 className="text-4xl md:text-5xl font-semibold text-transparent bg-clip-text bg-gradient-to-r from-gray-100 to-gray-400">
                  {profile.core_discipline || "Computer Science"}
                </h3>
              </div>
            </div>
          </motion.div>

          {/* Box 2: The Caliber */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="rounded-3xl p-8 backdrop-blur-2xl bg-[#0a0a0a]/80 border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.6)] flex flex-col items-center justify-center text-center relative"
          >
            <div className="absolute top-8 left-8 text-xs uppercase tracking-widest text-gray-500 font-semibold">The Caliber</div>
            
            {/* Glowing Ring for Academic Score */}
            <div className="relative w-40 h-40 mt-8 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="2" className="text-white/5" />
                <circle 
                  cx="50" cy="50" r="45" 
                  fill="none" 
                  stroke="url(#gradient)" 
                  strokeWidth="3" 
                  strokeDasharray={`${2 * Math.PI * 45}`}
                  strokeDashoffset={`${2 * Math.PI * 45 * (1 - 0.85)}`} 
                  className="drop-shadow-[0_0_12px_rgba(255,255,255,0.2)]" 
                />
                <defs>
                  <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#7C3AED" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-light text-white tracking-tighter">
                  {profile.degree_level === "Bachelor's" 
                    ? profile.academic_score || "3.8" 
                    : profile.undergrad_grade || "1st"}
                </span>
                <span className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold mt-1">Grade</span>
              </div>
            </div>
          </motion.div>

          {/* Box 3: The Passport */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="rounded-3xl p-8 backdrop-blur-2xl bg-[#0a0a0a]/80 border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.6)] flex flex-col"
          >
            <div className="text-xs uppercase tracking-widest text-gray-500 font-semibold mb-8">The Passport</div>
            
            <div className="space-y-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-black flex items-center justify-center border border-white/[0.08] shadow-inner">
                  <Globe className="w-5 h-5 text-gray-300" />
                </div>
                <div>
                  <div className="text-white font-medium text-lg">{profile.citizenship || "Global Citizen"}</div>
                  <div className="text-xs text-gray-500 uppercase tracking-wider mt-1">Citizenship</div>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <div className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold">Linguistic Stack</div>
                <div className="flex flex-wrap gap-2">
                  {profile.languages?.length ? profile.languages.map((l, i) => (
                    <span key={i} className="px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.08] text-sm text-gray-300 shadow-sm">
                      {l.language} <span className="text-gray-500 text-xs ml-1">{l.proficiency}</span>
                    </span>
                  )) : (
                    <span className="px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.08] text-sm text-gray-300 shadow-sm">
                      English <span className="text-gray-500 text-xs ml-1">Native</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Box 4: The Reality */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="md:col-span-2 rounded-3xl p-8 backdrop-blur-2xl bg-[#0a0a0a]/80 border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.6)] relative overflow-hidden"
          >
            {/* Extremely subtle gradient mesh for accent in the dark box */}
            <div className="absolute right-0 bottom-0 w-[500px] h-[500px] bg-[radial-gradient(circle_at_bottom_right,rgba(124,58,237,0.08)_0%,transparent_60%)] pointer-events-none" />
            
            <div className="flex flex-col h-full justify-between relative z-10">
              <div className="text-xs uppercase tracking-widest text-gray-500 font-semibold mb-8">The Financial Reality</div>
              
              <div className="flex items-end justify-between">
                <div>
                  <h3 className="text-4xl md:text-5xl font-light text-white mb-4">
                    {profile.funding_need?.replace(/_/g, ' ') || "Fully Funded"}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {profile.target_regions?.length ? profile.target_regions.slice(0,3).map((r, i) => (
                      <span key={i} className="px-3 py-1.5 rounded-md bg-black/50 border border-white/[0.08] text-gray-400 text-[10px] font-semibold uppercase tracking-widest">
                        {r}
                      </span>
                    )) : (
                      <span className="px-3 py-1.5 rounded-md bg-black/50 border border-white/[0.08] text-gray-400 text-[10px] font-semibold uppercase tracking-widest">
                        OPEN TO ANYWHERE
                      </span>
                    )}
                  </div>
                </div>
                <Wallet className="w-20 h-20 text-white/[0.04]" />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Mock Matches */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="mb-32"
        >
          <div className="flex items-center justify-between mb-10">
            <h2 className="text-3xl font-light text-white tracking-tight">Matched Intelligence</h2>
            <div className="text-xs text-gray-500 font-semibold tracking-widest uppercase">14 Programs Found</div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {mockMatches.map((match, idx) => (
              <motion.div
                key={idx}
                whileHover={{ y: -8, scale: 1.01 }}
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
                className="relative h-96 rounded-[2rem] overflow-hidden group border border-white/[0.08] cursor-pointer shadow-xl shadow-black/50"
              >
                <div className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 group-hover:scale-105 opacity-60 group-hover:opacity-80" style={{ backgroundImage: `url(${match.image})` }} />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/60 to-transparent" />
                
                <div className="absolute top-6 right-6">
                  <div className="px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-white font-medium text-xs flex items-center gap-2">
                    <Target className="w-3.5 h-3.5 text-[#7C3AED]" />
                    {match.matchScore}% Match
                  </div>
                </div>

                <div className="absolute bottom-0 left-0 right-0 p-8">
                  <div className="flex items-center gap-2 text-gray-400 text-xs font-semibold tracking-wider uppercase mb-3">
                    <MapPin className="w-3.5 h-3.5" />
                    {match.location}
                  </div>
                  <h3 className="text-3xl font-light text-white mb-2 leading-tight">{match.name}</h3>
                  <p className="text-gray-400 text-sm">{match.program}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </main>

      {/* The Hook CTA */}
      <motion.div 
        initial={{ opacity: 0, y: 100 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 1, type: "spring", stiffness: 200 }}
        className="fixed bottom-8 left-0 right-0 flex justify-center z-50 px-6"
      >
        <button className="group relative w-full max-w-xl mx-auto rounded-full p-[1px] overflow-hidden shadow-[0_0_40px_rgba(0,0,0,0.8)]">
          {/* Animated Gradient Border that feels sleek and dark */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-50 group-hover:opacity-100 animate-[spin_4s_linear_infinite]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#7C3AED]/0 via-[#7C3AED]/50 to-[#7C3AED]/0 opacity-0 group-hover:opacity-100 animate-[spin_4s_linear_infinite_reverse]" />
          
          <div className="relative bg-black rounded-full px-8 py-5 backdrop-blur-2xl flex flex-col sm:flex-row items-center justify-between transition-all duration-300 group-hover:bg-[#0a0a0a] gap-2 border border-white/[0.05]">
            <div className="flex items-center gap-4">
              <Award className="w-5 h-5 text-gray-300 shrink-0" />
              <span className="text-gray-200 font-medium text-sm sm:text-base md:text-lg tracking-tight">
                Create Free Account to Unlock All 14 Matches & Apply
              </span>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-500 group-hover:text-white transition-colors group-hover:translate-x-1 shrink-0" />
          </div>
        </button>
      </motion.div>

    </div>
  );
}
