"use client";

import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useOnboardingStore } from "@/store/useOnboardingStore";

interface GlobalHeaderProps {
  logoHref?: string;
  containerClassName?: string;
}

export default function GlobalHeader({ containerClassName }: GlobalHeaderProps = {}) {
  const profile = useOnboardingStore();
  const isOnboarded =
    !!profile.degree_level && !!profile.citizenship_country_code;
  const dynamicLogoHref = isOnboarded ? "/regions" : "/";

  return (
    <header className={containerClassName || "fixed top-0 left-0 w-full z-50 px-6 py-6 flex justify-between items-center pointer-events-none"}>

        <Link 
          href={dynamicLogoHref}
          className="pointer-events-auto font-bold tracking-tight text-xl text-white flex items-center gap-2 cursor-pointer transition-opacity hover:opacity-80 focus:outline-none"
        >
          <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.8)]" />
          UniOS
        </Link>

      <div className="absolute left-1/2 -translate-x-1/2 pointer-events-auto">
        <AnimatePresence>
            <motion.nav
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10, transition: { duration: 0.2 } }}
              className="hidden md:flex items-center gap-8 text-sm font-medium text-white/50 tracking-tight px-6 py-3 rounded-full backdrop-blur-xl bg-white/[0.02] border border-white/5 shadow-2xl"
            >
              <Link href="/regions" className="hover:text-white transition-colors duration-300">Regions</Link>
              <Link href="/coming-soon" className="hover:text-white transition-colors duration-300">Credential Check</Link>
              <Link href="/coming-soon" className="hover:text-white transition-colors duration-300">Motivational Letter Review</Link>
              <Link href="/coming-soon" className="hover:text-white transition-colors duration-300">Visa Kit</Link>
            </motion.nav>
        </AnimatePresence>
      </div>

      <div className="pointer-events-auto w-9" />
    </header>
  );
}
