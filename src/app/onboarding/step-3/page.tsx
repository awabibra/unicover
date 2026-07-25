"use client";

import { useState, Fragment } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useOnboardingStore } from "@/store/useOnboardingStore";
import { Combobox, Transition } from '@headlessui/react';
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { Search } from "lucide-react";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const specificMajors = [
  "Artificial Intelligence", "Corporate Finance", "Neuroscience",
  "Computer Science", "Software Engineering", "Mechanical Engineering",
  "Biomedical Engineering", "Aerospace Engineering", "Economics",
  "Business Administration", "Marketing", "Data Science",
  "Machine Learning", "Psychology", "International Relations",
  "Political Science", "Law", "Medicine", "Architecture",
  "Graphic Design", "History", "Physics", "Mathematics",
  "Biology", "Chemistry", "Philosophy", "English Literature",
  "Cybersecurity", "Environmental Science", "Robotics", "Information Technology",
  "Accounting", "Entrepreneurship", "Public Health", "Nursing", "Astrophysics",
  "Genetics", "Sociology", "Anthropology", "Linguistics", "Urban Planning"
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 20 } }
};

export default function OnboardingStep3() {
  const router = useRouter();
  
  const coreDiscipline = useOnboardingStore((state) => state.core_discipline);
  const setCoreDiscipline = useOnboardingStore((state) => state.setCoreDiscipline);
  
  const [query, setQuery] = useState('');

  const filteredMajors = query === ''
    ? specificMajors.slice(0, 5) // Show top 5 initially or none
    : specificMajors.filter((major) =>
        major.toLowerCase().replace(/\s+/g, '').includes(query.toLowerCase().replace(/\s+/g, ''))
      );

  const handleSelect = (major: string | null) => {
    if (major) setCoreDiscipline(major);
  };

  const handleContinue = () => {
    if (!coreDiscipline) return;
    router.push('/onboarding/step-4');
  };

  const handlePillClick = (category: string) => {
    setCoreDiscipline(category);
    setQuery('');
  };

  return (
    <motion.div exit={{ opacity: 0, y: -10 }} className="min-h-screen bg-[#0A0A0A] text-zinc-400 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#7C3AED]/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="text-center mb-16 z-10">
        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight"
        >
          What exactly do you want to study?
        </motion.h2>
      </div>
      
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-6 w-full max-w-2xl mx-auto z-10"
      >
        <motion.div variants={itemVariants}>
          <Combobox value={coreDiscipline ?? undefined} onChange={handleSelect}>
            <div className="relative mt-1">
              {/* Raycast Style Search Bar */}
              <div className="relative w-full cursor-text rounded-2xl bg-[#0d0d0d] border border-white/10 text-left shadow-[0_0_15px_rgba(255,255,255,0.05)] focus-within:shadow-[0_0_30px_rgba(124,58,237,0.2)] focus-within:border-[#7C3AED] transition-all duration-500 flex items-center group h-16 md:h-20">
                <Search className="absolute left-6 w-6 h-6 text-zinc-500 group-focus-within:text-[#7C3AED] transition-colors" />
                <Combobox.Input
                  className="w-full h-full border-none pl-16 pr-6 text-lg md:text-xl leading-5 text-white bg-transparent outline-none placeholder-zinc-600 focus:ring-0"
                  displayValue={(major: string | undefined) => major || ''}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="e.g., Artificial Intelligence, Corporate Finance, Neuroscience..."
                />
              </div>

              <Transition
                as={Fragment}
                leave="transition ease-in duration-100"
                leaveFrom="opacity-100"
                leaveTo="opacity-0"
                afterLeave={() => setQuery('')}
              >
                <Combobox.Options className="absolute mt-4 max-h-80 w-full overflow-auto rounded-2xl bg-[#121212] border border-white/10 py-2 text-base shadow-[0_0_40px_rgba(0,0,0,0.5)] ring-1 ring-black/5 focus:outline-none sm:text-sm z-50">
                  {filteredMajors.length === 0 && query !== '' ? (
                    <div className="relative cursor-default select-none py-4 px-6 text-zinc-500">
                      No specific majors found for “{query}”. You can still select it or try a different term.
                      <button 
                        onClick={() => handleSelect(query)}
                        className="block mt-2 text-[#7C3AED] hover:underline"
                      >
                        Use “{query}” anyway
                      </button>
                    </div>
                  ) : (
                    filteredMajors.map((major, idx) => (
                      <Combobox.Option
                        key={idx}
                        className={({ active }) =>
                          cn(
                            "relative cursor-pointer select-none py-3 pl-6 pr-6 transition-colors",
                            active ? "bg-[#7C3AED]/20 text-white" : "text-zinc-400"
                          )
                        }
                        value={major}
                      >
                        {({ selected }) => (
                          <span className={cn("block truncate text-lg", selected ? "font-medium text-[#7C3AED]" : "font-normal")}>
                            {major}
                          </span>
                        )}
                      </Combobox.Option>
                    ))
                  )}
                </Combobox.Options>
              </Transition>
            </div>
          </Combobox>
        </motion.div>

        {/* Minimalist Pills */}
        <motion.div variants={itemVariants} className="flex justify-center gap-3">
          {['STEM', 'Business', 'Arts'].map((pill) => {
            const isSelected = coreDiscipline === pill;
            return (
              <button
                key={pill}
                onClick={() => handlePillClick(pill)}
                className={cn(
                  "px-4 py-1.5 rounded-full border transition-all duration-300 backdrop-blur-md text-xs",
                  isSelected 
                    ? "bg-[#7C3AED] border-[#7C3AED] text-white shadow-[0_0_15px_rgba(124,58,237,0.4)]"
                    : "border-white/10 bg-white/[0.02] text-zinc-500 hover:text-white hover:border-white/30 hover:bg-white/[0.05]"
                )}
              >
                Browse {pill}
              </button>
            );
          })}
        </motion.div>
      </motion.div>

      {/* Continue Button */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: coreDiscipline ? 1 : 0, y: coreDiscipline ? 0 : 20 }}
        transition={{ duration: 0.3 }}
        className="fixed bottom-12 left-0 right-0 flex justify-center z-20 pointer-events-none"
      >
        <button
          onClick={handleContinue}
          disabled={!coreDiscipline}
          className={cn(
            "px-8 py-4 rounded-full font-medium transition-all duration-300 backdrop-blur-md flex items-center gap-2 pointer-events-auto",
            coreDiscipline 
              ? "bg-white text-black hover:bg-zinc-200 hover:scale-105 shadow-[0_0_40px_rgba(255,255,255,0.2)]"
              : "bg-white/10 text-white/30 cursor-not-allowed"
          )}
        >
          Continue
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </button>
      </motion.div>
    </motion.div>
  );
}
