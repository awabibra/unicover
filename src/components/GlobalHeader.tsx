"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Layers } from "lucide-react";
import Link from "next/link";

interface GlobalHeaderProps {
  isFocused: boolean;
  onExitFocus: () => void;
}

export default function GlobalHeader({ isFocused, onExitFocus }: GlobalHeaderProps) {
  return (
    <header className="fixed top-0 left-0 w-full z-50 px-6 py-6 flex justify-between items-center pointer-events-none">
      {/* Brand (Left) */}
      {isFocused ? (
        <button 
          onClick={onExitFocus}
          className="pointer-events-auto font-bold tracking-tight text-xl text-white flex items-center gap-2 cursor-pointer transition-opacity hover:opacity-80 focus:outline-none"
        >
          <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.8)]" />
          UniOS
        </button>
      ) : (
        <Link 
          href="/"
          className="pointer-events-auto font-bold tracking-tight text-xl text-white flex items-center gap-2 cursor-pointer transition-opacity hover:opacity-80 focus:outline-none"
        >
          <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.8)]" />
          UniOS
        </Link>
      )}

      {/* Center Navigation */}
      <div className="absolute left-1/2 -translate-x-1/2 pointer-events-auto">
        <AnimatePresence>
          {!isFocused && (
            <motion.nav
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10, transition: { duration: 0.2 } }}
              className="hidden md:flex items-center gap-8 text-sm font-medium text-white/50 tracking-tight px-6 py-3 rounded-full backdrop-blur-xl bg-white/[0.02] border border-white/5 shadow-2xl"
            >
              <a href="#" className="hover:text-white transition-colors duration-300">Manifesto</a>
              <Link href="/regions" className="hover:text-white transition-colors duration-300">Regions</Link>
              <a href="#" className="hover:text-white transition-colors duration-300">The Engine</a>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>

      {/* Action Button (Right) */}
      <div className="pointer-events-auto flex items-center">
        <AnimatePresence mode="wait">
          {!isFocused ? (
            <motion.div
              key="auth-profile"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
              className="flex items-center gap-4"
            >
              <Link
                href="/dashboard"
                className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors text-zinc-300 hover:text-white backdrop-blur-md"
              >
                <Layers className="w-4 h-4" />
              </Link>
              <button className="hover:scale-105 transition-transform focus:outline-none flex items-center justify-center">
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-400 shadow-[0_0_12px_rgba(99,102,241,0.3)] border border-white/10" />
              </button>
            </motion.div>
          ) : (
            <motion.button
              key="close"
              initial={{ opacity: 0, scale: 0.9, rotate: -90 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.9, rotate: 90, transition: { duration: 0.2 } }}
              onClick={onExitFocus}
              className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors focus:outline-none backdrop-blur-md shadow-2xl"
            >
              <X className="w-5 h-5 text-white" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
