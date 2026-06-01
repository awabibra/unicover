"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ChevronRight, Globe, GraduationCap, MapPin } from "lucide-react";
import OnboardingEngine from "@/components/OnboardingEngine";
import GlobalHeader from "@/components/GlobalHeader";
import { useRouter } from "next/navigation";

export default function Home() {
  const [isHovered, setIsHovered] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const router = useRouter();

  // Framer Motion spring physics config
  const springConfig = { type: "spring" as const, stiffness: 100, damping: 20, mass: 1 };

  return (
    <main className="relative w-full flex flex-col items-center selection:bg-indigo-500/30 selection:text-white">
      <section className="relative min-h-screen w-full flex flex-col items-center">
        
        {/* Background Ambient Glow & Lighting Effects - Always visible */}
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden flex items-center justify-center">
          {/* Aceternity-style ambient glowing grid */}
          <div 
            className="absolute inset-0 opacity-[0.15]"
            style={{
              backgroundImage: `
                linear-gradient(to right, #80808012 1px, transparent 1px),
                linear-gradient(to bottom, #80808012 1px, transparent 1px)
              `,
              backgroundSize: '40px 40px',
              maskImage: 'radial-gradient(ellipse 60% 60% at 50% 50%, #000 40%, transparent 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 60% 60% at 50% 50%, #000 40%, transparent 100%)'
            }}
          />
          
          {/* Moving radial gradients (Light leak effect) */}
          <motion.div 
            animate={{
              scale: isHovered || showOnboarding ? 1.1 : 1,
              opacity: showOnboarding ? 0.2 : isHovered ? 0.8 : 0.5,
            }}
            transition={{ duration: 1.5, ease: "easeInOut" }}
            className="absolute w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-[120px] mix-blend-screen" 
          />
          <motion.div 
            animate={{
              scale: isHovered || showOnboarding ? 1.15 : 1,
              opacity: showOnboarding ? 0.1 : isHovered ? 0.6 : 0.4,
            }}
            transition={{ duration: 2, ease: "easeInOut" }}
            className="absolute w-[500px] h-[500px] bg-fuchsia-600/10 rounded-full blur-[120px] mix-blend-screen translate-x-32 -translate-y-24" 
          />
        </div>

        {/* The Global Header */}
        <GlobalHeader 
          isFocused={showOnboarding} 
          onExitFocus={() => setShowOnboarding(false)} 
        />

        {/* The Main Viewport Transitions */}
        <AnimatePresence mode="wait">
          {!showOnboarding ? (
            <motion.div key="hero-viewport" className="relative z-10 flex flex-col items-center flex-1 w-full max-w-5xl px-6 pt-32 pb-32 text-center h-full">
              <div className="flex flex-col items-center justify-center flex-1 w-full">
                {/* Overline Badge */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ opacity: 0, y: 20, transition: { duration: 0.3, ease: "easeIn" } }}
                  transition={{ ...springConfig, delay: 0.1 }}
                  className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.08] mb-8 relative group overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/20 via-fuchsia-500/20 to-indigo-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-700 blur-md" />
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400 relative z-10" />
                  <span className="text-xs font-medium tracking-wide text-white/70 relative z-10 uppercase">
                    For international students looking at Europe, UK & MENA
                  </span>
                </motion.div>

                {/* Main Headline */}
                <motion.h1
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ opacity: 0, y: 20, transition: { duration: 0.3, ease: "easeIn" } }}
                  transition={{ ...springConfig, delay: 0.2 }}
                  className="text-5xl md:text-7xl font-semibold tracking-tighter leading-[1.1] mb-8 max-w-4xl"
                >
                  <span className="bg-gradient-to-b from-white to-white/70 bg-clip-text text-transparent">
                    You've read the rankings.<br />
                    You've watched the vlogs.<br />
                  </span>
                  <span className="bg-gradient-to-br from-white/40 to-zinc-400 bg-clip-text text-transparent">
                    You still don't know.
                  </span>
                </motion.h1>

                {/* Subtext */}
                <motion.p
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ opacity: 0, y: 20, transition: { duration: 0.3, ease: "easeIn" } }}
                  transition={{ ...springConfig, delay: 0.3 }}
                  className="text-lg md:text-xl text-white/40 max-w-2xl font-medium tracking-tight mb-8"
                >
                  The noise stops here. A discovery engine that actually understands what you're looking for.
                </motion.p>

                {/* The Interaction Point */}
                <motion.div
                  initial={{ y: 30, opacity: 0, scale: 0.95 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ scale: 0.9, opacity: 0, transition: { duration: 0.3 } }}
                  transition={{ ...springConfig, delay: 0.4 }}
                  className="relative group cursor-pointer"
                  onMouseEnter={() => setIsHovered(true)}
                  onMouseLeave={() => setIsHovered(false)}
                  onClick={() => router.push('/onboarding/step-1')}
                >
                  {/* Glowing backdrop reacting to hover */}
                  <div className="absolute -inset-1.5 bg-gradient-to-r from-indigo-500 to-fuchsia-600 rounded-full blur opacity-20 group-hover:opacity-60 transition duration-500" />
                  
                  <div className="relative flex items-center gap-4 px-8 py-4 bg-[#0a0a0f] bg-gradient-to-b from-white/5 to-transparent rounded-full border border-white/10 border-t-white/20 group-hover:border-white/30 transition-all duration-300 transform group-hover:scale-[1.02] shadow-2xl">
                    <span className="text-base font-medium tracking-tight bg-gradient-to-r from-white to-white/80 bg-clip-text text-transparent">
                      Start the conversation
                    </span>
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-white/5 group-hover:bg-indigo-500 transition-colors duration-300">
                      <ChevronRight className="w-4 h-4 text-white group-hover:translate-x-0.5 transition-transform duration-300" />
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* The Control Layer Hint */}
              <motion.div
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ opacity: 0, y: 20, transition: { duration: 0.3, ease: "easeIn" } }}
                transition={{ ...springConfig, delay: 0.6 }}
                className="absolute bottom-10 z-10 w-full max-w-4xl flex flex-col items-center"
              >
                <div className="relative z-10 flex flex-wrap justify-center items-center gap-4 opacity-70 hover:opacity-100 transition-opacity duration-500 px-6">
                  <div className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-white/[0.02] border border-white/[0.05] backdrop-blur-md">
                    <Globe className="w-4 h-4 text-white/50" />
                    <span className="text-sm font-medium tracking-tight text-white/70">Region: Europe</span>
                  </div>
                  <div className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-white/[0.02] border border-white/[0.05] backdrop-blur-md">
                    <GraduationCap className="w-4 h-4 text-white/50" />
                    <span className="text-sm font-medium tracking-tight text-white/70">Tuition: &lt; €15k</span>
                  </div>
                  <div className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-white/[0.02] border border-white/[0.05] backdrop-blur-md">
                    <MapPin className="w-4 h-4 text-white/50" />
                    <span className="text-sm font-medium tracking-tight text-white/70">Campus Vibe: Urban</span>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          ) : (
            <OnboardingEngine key="onboarding" onClose={() => setShowOnboarding(false)} />
          )}
        </AnimatePresence>
      </section>
    </main>
  );
}
