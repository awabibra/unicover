"use client";

import { useState, Fragment } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useOnboardingStore } from "@/store/useOnboardingStore";
import { Combobox, Listbox, Transition } from '@headlessui/react';
import { ChevronDown } from "lucide-react";
import { countries } from "@/lib/countries";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, scale: 0.9 },
  show: { 
    opacity: 1, scale: 1,
    transition: { type: "spring" as const, stiffness: 300, damping: 20 }
  }
};

const degreeLevels = ["Bachelor's", "Master's", "PhD"];
const intakeOptions = ["Fall 2026", "Spring 2027", "Fall 2027+"];
const ageOptions = ["Under 18", "18-21", "22-25", "26-30", "31+"];

function CountryCombobox({ value, onChange, label }: { value: string | null, onChange: (val: string) => void, label: string }) {
  const [query, setQuery] = useState('')

  const filteredCountries = query === ''
    ? countries
    : countries.filter((country) =>
        country.toLowerCase().replace(/\s+/g, '').includes(query.toLowerCase().replace(/\s+/g, ''))
      )

  return (
    <motion.div variants={itemVariants} className="flex flex-col gap-3">
      <label className="text-sm text-zinc-500 uppercase tracking-widest font-medium">{label}</label>
      <Combobox value={value} onChange={onChange}>
        <div className="relative mt-1">
          <div className="relative w-full cursor-text rounded-xl bg-white/[0.03] border border-white/10 text-left shadow-md focus-within:border-[#7C3AED] focus-within:ring-1 focus-within:ring-[#7C3AED] transition-colors flex items-center group hover:bg-white/10">
            <Combobox.Input
              className="w-full border-none py-3 pl-4 pr-10 text-sm leading-5 text-white bg-transparent outline-none placeholder-zinc-500 focus:ring-0"
              displayValue={(country: string | null) => country || ''}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search country..."
            />
            <Combobox.Button className="absolute inset-y-0 right-0 flex items-center pr-4">
              <ChevronDown className="h-4 w-4 text-zinc-400 group-hover:text-white transition-colors" aria-hidden="true" />
            </Combobox.Button>
          </div>
          <Transition
            as={Fragment}
            leave="transition ease-in duration-100"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
            afterLeave={() => setQuery('')}
          >
            <Combobox.Options className="absolute mt-2 max-h-60 w-full overflow-auto rounded-xl bg-[#121212] border border-white/10 py-1 text-base shadow-[0_0_40px_rgba(0,0,0,0.5)] ring-1 ring-black/5 focus:outline-none sm:text-sm z-50">
              {filteredCountries.length === 0 && query !== '' ? (
                <div className="relative cursor-default select-none py-2 px-4 text-zinc-500">
                  Nothing found.
                </div>
              ) : (
                filteredCountries.map((country, idx) => (
                  <Combobox.Option
                    key={idx}
                    className={({ active }) =>
                      cn(
                        "relative cursor-pointer select-none py-2.5 pl-4 pr-4 transition-colors",
                        active ? "bg-[#7C3AED]/20 text-white" : "text-zinc-400"
                      )
                    }
                    value={country}
                  >
                    {({ selected }) => (
                      <span className={cn("block truncate", selected ? "font-medium text-[#7C3AED]" : "font-normal")}>
                        {country}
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
  )
}

function SimpleDropdown({ value, onChange, label, options }: { value: string | null, onChange: (val: string) => void, label: string, options: string[] }) {
  return (
    <motion.div variants={itemVariants} className="flex flex-col gap-3">
      <label className="text-sm text-zinc-500 uppercase tracking-widest font-medium">{label}</label>
      <Listbox value={value} onChange={onChange}>
        <div className="relative mt-1">
          <Listbox.Button className="relative w-full cursor-pointer rounded-xl bg-white/[0.03] border border-white/10 text-left shadow-md py-3 pl-4 pr-10 text-sm leading-5 text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#7C3AED] group">
            <span className={cn("block truncate", !value && "text-zinc-500")}>{value || `Select ${label.toLowerCase()}...`}</span>
            <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4">
              <ChevronDown className="h-4 w-4 text-zinc-400 group-hover:text-white transition-colors" aria-hidden="true" />
            </span>
          </Listbox.Button>
          <Transition
            as={Fragment}
            leave="transition ease-in duration-100"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <Listbox.Options className="absolute mt-2 max-h-60 w-full overflow-auto rounded-xl bg-[#121212] border border-white/10 py-1 text-base shadow-[0_0_40px_rgba(0,0,0,0.5)] ring-1 ring-black/5 focus:outline-none sm:text-sm z-50">
              {options.map((opt, idx) => (
                <Listbox.Option
                  key={idx}
                  className={({ active }) =>
                    cn(
                      "relative cursor-pointer select-none py-2.5 pl-4 pr-4 transition-colors",
                      active ? "bg-[#7C3AED]/20 text-white" : "text-zinc-400"
                    )
                  }
                  value={opt}
                >
                  {({ selected }) => (
                    <span className={cn("block truncate", selected ? "font-medium text-[#7C3AED]" : "font-normal")}>
                      {opt}
                    </span>
                  )}
                </Listbox.Option>
              ))}
            </Listbox.Options>
          </Transition>
        </div>
      </Listbox>
    </motion.div>
  )
}

export default function OnboardingStep1() {
  const router = useRouter();
  
  const degreeLevel = useOnboardingStore((state) => state.degree_level);
  const setDegreeLevel = useOnboardingStore((state) => state.setDegreeLevel);
  
  const citizenship = useOnboardingStore((state) => state.citizenship);
  const setCitizenship = useOnboardingStore((state) => state.setCitizenship);
  
  const residency = useOnboardingStore((state) => state.residency);
  const setResidency = useOnboardingStore((state) => state.setResidency);

  const targetIntake = useOnboardingStore((state) => state.target_intake);
  const setTargetIntake = useOnboardingStore((state) => state.setTargetIntake);

  const ageBracket = useOnboardingStore((state) => state.age_bracket);
  const setAgeBracket = useOnboardingStore((state) => state.setAgeBracket);

  const hasUniversityCredits = useOnboardingStore((state) => state.has_university_credits);
  const setHasUniversityCredits = useOnboardingStore((state) => state.setHasUniversityCredits);

  const handleContinue = () => {
    if (!degreeLevel || !citizenship || !residency || !targetIntake || !ageBracket) return;
    if (degreeLevel === "Bachelor's" && hasUniversityCredits === null) return;
    router.push('/onboarding/step-2');
  };

  const isComplete = degreeLevel && citizenship && residency && targetIntake && ageBracket && (degreeLevel !== "Bachelor's" || hasUniversityCredits !== null);

  return (
    <motion.div exit={{ opacity: 0, y: -10 }} className="min-h-screen bg-[#0A0A0A] text-zinc-400 flex flex-col items-center justify-center p-6 relative overflow-hidden pb-32">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#7C3AED]/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="text-center mb-16 z-10 mt-10">
        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight"
        >
          Let&apos;s establish your baseline.
        </motion.h2>
      </div>
      
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-10 w-full max-w-md mx-auto z-10"
      >
        {/* Degree Level Segmented Control */}
        <motion.div variants={itemVariants} className="flex flex-col gap-3">
          <label className="text-sm text-zinc-500 uppercase tracking-widest font-medium">Degree Level</label>
          <div className="flex p-1 bg-white/[0.03] border border-white/10 rounded-full">
            {degreeLevels.map((level) => {
              const isSelected = degreeLevel === level;
              return (
                <button
                  key={level}
                  onClick={() => setDegreeLevel(level)}
                  className={cn(
                    "flex-1 py-2.5 px-4 rounded-full text-sm font-medium transition-all duration-300",
                    isSelected 
                      ? "bg-[#7C3AED] text-white shadow-[0_0_20px_rgba(124,58,237,0.4)]" 
                      : "text-zinc-400 hover:text-white hover:bg-white/5"
                  )}
                >
                  {level}
                </button>
              );
            })}
          </div>
        </motion.div>

        <AnimatePresence>
          {degreeLevel === "Bachelor's" && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col gap-3 overflow-hidden"
            >
              <label className="text-sm text-zinc-500 uppercase tracking-widest font-medium">Do you have previous university credits?</label>
              <div className="flex p-1 bg-white/[0.03] border border-white/10 rounded-full w-full mx-auto">
                <button
                  onClick={() => setHasUniversityCredits(true)}
                  className={cn(
                    "flex-1 py-2.5 px-4 text-sm font-medium transition-all duration-300 rounded-full h-full",
                    hasUniversityCredits === true ? "bg-[#7C3AED] text-white shadow-[0_0_20px_rgba(124,58,237,0.4)]" : "text-zinc-400 hover:text-white hover:bg-white/5"
                  )}
                >
                  Yes (Transfer)
                </button>
                <button
                  onClick={() => setHasUniversityCredits(false)}
                  className={cn(
                    "flex-1 py-2.5 px-4 text-sm font-medium transition-all duration-300 rounded-full h-full",
                    hasUniversityCredits === false ? "bg-[#7C3AED] text-white shadow-[0_0_20px_rgba(124,58,237,0.4)]" : "text-zinc-400 hover:text-white hover:bg-white/5"
                  )}
                >
                  No (First Year)
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Citizenship Combobox */}
        <CountryCombobox 
          label="Citizenship (Passport)" 
          value={citizenship} 
          onChange={setCitizenship} 
        />

        {/* Residency Combobox */}
        <CountryCombobox 
          label="Current Legal Residency" 
          value={residency} 
          onChange={setResidency} 
        />

        <div className="flex flex-col md:flex-row gap-6 w-full">
          <div className="flex-1">
            <SimpleDropdown 
              label="Target Intake"
              value={targetIntake}
              onChange={setTargetIntake}
              options={intakeOptions}
            />
          </div>
          <div className="flex-1">
            <SimpleDropdown 
              label="Age Bracket"
              value={ageBracket}
              onChange={setAgeBracket}
              options={ageOptions}
            />
          </div>
        </div>

      </motion.div>

      {/* Continue Button */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: isComplete ? 1 : 0, y: isComplete ? 0 : 20 }}
        transition={{ duration: 0.3 }}
        className="fixed bottom-12 left-0 right-0 flex justify-center z-20 pointer-events-none"
      >
        <button
          onClick={handleContinue}
          disabled={!isComplete}
          className={cn(
            "px-8 py-4 rounded-full font-medium transition-all duration-300 backdrop-blur-md flex items-center gap-2 pointer-events-auto",
            isComplete 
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
