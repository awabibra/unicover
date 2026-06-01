"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, ExternalLink, CheckCircle } from "lucide-react";
import GlobalHeader from "../../components/GlobalHeader";
import Link from "next/link";
import { usePipelineStore, type University } from "@/store/usePipelineStore";

// Helper to calculate grid spans
const getGridSpanClasses = (match: number) => {
  if (match >= 90) return "col-span-2 row-span-2";
  if (match >= 75) return "col-span-2 row-span-1";
  return "col-span-1 row-span-1";
};

// Animation Variants
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } },
};

export default function DashboardPage() {
  const { savedUniversities } = usePipelineStore();
  const [mounted, setMounted] = useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-[#030303] text-white pt-32">
      <GlobalHeader isFocused={false} onExitFocus={() => {}} />
      <header className="pb-10 px-8 max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight">Your Wishlist</h1>
          <p className="text-zinc-400 mt-2 text-lg">Universities you've saved, organized by your match potential.</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: "easeOut", delay: 0.2 }}
        >
          <Link href="/discover/results" className="px-6 py-3 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 text-white font-medium backdrop-blur-md transition-colors flex items-center gap-2 text-sm shadow-[0_0_15px_rgba(255,255,255,0.05)]">
            Explore Universities
          </Link>
        </motion.div>
      </header>

      {savedUniversities.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-32 px-8 max-w-7xl mx-auto">
          <p className="text-2xl text-zinc-400 font-medium mb-8">Your pipeline is empty.</p>
          <Link href="/discover/results" className="px-8 py-4 rounded-full bg-violet-600 hover:bg-violet-700 text-white font-bold tracking-wide transition-colors">
            Discover Universities
          </Link>
        </div>
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-2 md:grid-cols-4 gap-4 auto-rows-[160px] grid-flow-dense p-8 max-w-7xl mx-auto"
        >
          {savedUniversities.map((uni) => (
            <UniversityCard key={uni.id} uni={uni} />
          ))}
        </motion.div>
      )}
    </div>
  );
}

function UniversityCard({ uni }: { uni: University }) {
  const spanClasses = getGridSpanClasses(uni.matchPercentage);
  const [isHovered, setIsHovered] = useState(false);
  const { removeUniversity } = usePipelineStore();

  return (
    <motion.div
      variants={itemVariants}
      className={`relative rounded-3xl overflow-hidden group bg-zinc-900 ${spanClasses}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      whileHover={{
        scale: 1.02,
        zIndex: 10,
        boxShadow: "0 0 40px rgba(255,255,255,0.1)",
      }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      {/* Background Image */}
      <img
        src={uni.image}
        alt={uni.name}
        className="absolute inset-0 w-full h-full object-cover z-0 rounded-2xl transition-transform duration-700 group-hover:scale-105"
      />

      {/* Deep Inset Gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#08070B] via-[#08070B]/40 to-transparent opacity-90 transition-opacity duration-500 group-hover:opacity-100 z-10" />

      {/* Content */}
      <div className="absolute inset-0 p-4 md:p-5 flex flex-col justify-end pointer-events-none z-20">
        <h2 className="text-xl md:text-2xl font-semibold tracking-tight text-white mb-2 drop-shadow-md leading-tight">
          {uni.name}
        </h2>
        <div className="flex items-center">
          <span
            className={`px-3 py-1 rounded-full text-sm font-medium border backdrop-blur-md shadow-[0_0_15px_rgba(255,255,255,0.1)]
              ${
                uni.matchPercentage >= 90
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                  : uni.matchPercentage >= 75
                  ? "bg-blue-500/20 text-blue-300 border-blue-500/30"
                  : "bg-zinc-500/20 text-zinc-300 border-zinc-500/30"
              }
            `}
          >
            {uni.matchPercentage}% Match
          </span>
        </div>
      </div>

      {/* Hover Glassmorphic Overlay for Quick Actions */}
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0, y: 10, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 10, filter: "blur(10px)" }}
            transition={{ duration: 0.2 }}
            className="absolute top-4 right-4 flex flex-col space-y-2 pointer-events-auto"
          >
            <ActionButton icon={<ExternalLink size={18} />} label="View Details" />
            <ActionButton icon={<CheckCircle size={18} />} label="Mark Applied" />
            <ActionButton icon={<Trash2 size={18} />} label="Remove" variant="danger" onClick={() => removeUniversity(uni.id)} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function ActionButton({ icon, label, variant = "default", onClick }: { icon: React.ReactNode; label: string; variant?: "default" | "danger"; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`group/btn flex items-center justify-end w-10 h-10 rounded-full backdrop-blur-xl border transition-all duration-300 hover:w-36 overflow-hidden
        ${
          variant === "danger"
            ? "bg-red-500/20 border-red-500/30 text-red-200 hover:bg-red-500/40"
            : "bg-white/10 border-white/20 text-white hover:bg-white/20"
        }
      `}
      title={label}
    >
      <span className="whitespace-nowrap font-medium opacity-0 group-hover/btn:opacity-100 transition-opacity duration-300 delay-100 flex-1 text-center text-sm ml-2">
        {label}
      </span>
      <div className="min-w-[40px] flex items-center justify-center">{icon}</div>
    </button>
  );
}
