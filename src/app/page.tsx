"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ChevronRight, Globe, GraduationCap, MapPin } from "lucide-react";
import GlobalHeader from "@/components/GlobalHeader";
import { useRouter } from "next/navigation";

export default function Home() {
  const [isHovered, setIsHovered] = useState(false);
  const router = useRouter();

  const springConfig = { type: "spring" as const, stiffness: 100, damping: 20, mass: 1 };

  return (
    <main className="relative w-full flex flex-col items-center selection:bg-indigo-500/30 selection:text-white">
      <section className="relative min-h-screen w-full flex flex-col items-center">
        
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden flex items-center justify-center">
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
          
          <motion.div 
            animate={{
              scale: isHovered ? 1.1 : 1,
              opacity: isHovered ? 0.8 : 0.5,
            }}
            transition={{ duration: 1.5, ease: "easeInOut" }}
            className="absolute w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-[120px] mix-blend-screen" 
          />
          <motion.div 
            animate={{
              scale: isHovered ? 1.15 : 1,
              opacity: isHovered ? 0.6 : 0.4,
            }}
            transition={{ duration: 2, ease: "easeInOut" }}
            className="absolute w-[500px] h-[500px] bg-fuchsia-600/10 rounded-full blur-[120px] mix-blend-screen translate-x-32 -translate-y-24" 
          />
        </div>

        <GlobalHeader />

        <AnimatePresence mode="wait">
          <motion.div key="hero-viewport" className="relative z-10 flex flex-col items-center flex-1 w-full max-w-5xl px-6 pt-32 pb-32 text-center h-full">
            <div className="flex flex-col items-center justify-center flex-1 w-full">
                <motion.h1
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ opacity: 0, y: 20, transition: { duration: 0.3, ease: "easeIn" } }}
                  transition={{ ...springConfig, delay: 0.2 }}
                  className="text-5xl md:text-7xl font-semibold tracking-tighter leading-[1.1] mb-8 max-w-4xl"
                >
                  <span className="bg-gradient-to-b from-white to-white/70 bg-clip-text text-transparent">
                    Opportunities are waiting.<br />
                  </span>
                  <span className="bg-gradient-to-br from-white/40 to-zinc-400 bg-clip-text text-transparent">
                    Standard search engines just can&apos;t find them.
                  </span>
                </motion.h1>

                <motion.p
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ opacity: 0, y: 20, transition: { duration: 0.3, ease: "easeIn" } }}
                  transition={{ ...springConfig, delay: 0.3 }}
                  className="text-xl md:text-2xl text-zinc-300 max-w-2xl font-medium tracking-tight mb-10"
                >
                  Find the <i className="font-serif italic text-white/90">perfect</i> university for <strong className="font-black text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-fuchsia-400 drop-shadow-lg">YOU.</strong>
                </motion.p>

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
                  <div className="absolute -inset-1.5 bg-gradient-to-r from-indigo-500 to-fuchsia-600 rounded-full blur opacity-20 group-hover:opacity-60 transition duration-500" />
                  
                  <div className="relative flex items-center gap-4 px-8 py-4 bg-[#0a0a0f] bg-gradient-to-b from-white/5 to-transparent rounded-full border border-white/10 border-t-white/20 group-hover:border-white/30 transition-all duration-300 transform group-hover:scale-[1.02] shadow-2xl">
                    <span className="text-base font-medium tracking-tight bg-gradient-to-r from-white to-white/80 bg-clip-text text-transparent">
                      Start the search
                    </span>
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-white/5 group-hover:bg-indigo-500 transition-colors duration-300">
                      <ChevronRight className="w-4 h-4 text-white group-hover:translate-x-0.5 transition-transform duration-300" />
                    </div>
                  </div>
                </motion.div>
              </div>


            </motion.div>
        </AnimatePresence>
      </section>
    </main>
  );
}
