"use client";

import { useState, Fragment, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useOnboardingStore } from "@/store/useOnboardingStore";
import { Combobox, Listbox, Transition } from '@headlessui/react';
import { ChevronDown, Plus, X, Check } from "lucide-react";
import { Proficiency, SpokenLanguage, FormalEnglishCert } from "@/types/university";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const commonLanguages = [
  "English", "Mandarin Chinese", "Hindi", "Spanish", "French", "Arabic", 
  "Bengali", "Russian", "Portuguese", "Urdu", "Indonesian", "German", 
  "Japanese", "Marathi", "Telugu", "Turkish", "Tamil", "Cantonese", 
  "Vietnamese", "Tagalog", "Korean", "Persian", "Hausa", "Swahili", 
  "Javanese", "Italian", "Punjabi", "Gujarati", "Thai", "Amharic", 
  "Kannada", "Bhojpuri", "Dutch", "Polish", "Ukrainian", "Other"
];

const proficiencies: Proficiency[] = ['Native', 'Fluent/C1+', 'Intermediate/B1', 'Basic'];
const certTypes = ['IELTS', 'TOEFL', 'Duolingo'];

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 20 } }
};

function LanguageCombobox({ value, onChange }: { value: string, onChange: (val: string) => void }) {
  const [query, setQuery] = useState('')

  const filteredLanguages = query === ''
    ? commonLanguages
    : commonLanguages.filter((lang) =>
        lang.toLowerCase().replace(/\s+/g, '').includes(query.toLowerCase().replace(/\s+/g, ''))
      )

  return (
    <Combobox value={value} onChange={onChange}>
      <div className="relative flex-1">
        <div className="relative w-full cursor-text rounded-xl bg-white/[0.03] border border-white/10 text-left shadow-md focus-within:border-[#7C3AED] focus-within:ring-1 focus-within:ring-[#7C3AED] transition-colors flex items-center group hover:bg-white/10 h-[52px]">
          <Combobox.Input
            className="w-full border-none pl-4 pr-10 text-sm leading-5 text-white bg-transparent outline-none placeholder-zinc-500 focus:ring-0"
            displayValue={(lang: string) => lang || ''}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search language..."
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
            {filteredLanguages.length === 0 && query !== '' ? (
              <div className="relative cursor-default select-none py-2 px-4 text-zinc-500">
                Nothing found.
              </div>
            ) : (
              filteredLanguages.map((lang, idx) => (
                <Combobox.Option
                  key={idx}
                  className={({ active }) =>
                    cn(
                      "relative cursor-pointer select-none py-2.5 pl-4 pr-4 transition-colors",
                      active ? "bg-[#7C3AED]/20 text-white" : "text-zinc-400"
                    )
                  }
                  value={lang}
                >
                  {({ selected }) => (
                    <span className={cn("block truncate", selected ? "font-medium text-[#7C3AED]" : "font-normal")}>
                      {lang}
                    </span>
                  )}
                </Combobox.Option>
              ))
            )}
          </Combobox.Options>
        </Transition>
      </div>
    </Combobox>
  )
}

function SimpleDropdown({ value, onChange, options }: { value: string | null, onChange: (val: string) => void, options: string[] }) {
  return (
    <Listbox value={value} onChange={onChange}>
      <div className="relative w-full">
        <Listbox.Button className="relative w-full cursor-pointer rounded-xl bg-white/[0.03] border border-white/10 text-left shadow-md py-3 pl-4 pr-10 text-sm leading-5 text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#7C3AED] group">
          <span className={cn("block truncate", !value && "text-zinc-500")}>{value || `Select...`}</span>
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
  )
}

export default function OnboardingStep2() {
  const router = useRouter();
  
  const languages = useOnboardingStore((state) => state.languages);
  const setLanguages = useOnboardingStore((state) => state.setLanguages);
  
  const willLearnLanguage = useOnboardingStore((state) => state.will_learn_language);
  const setWillLearnLanguage = useOnboardingStore((state) => state.setWillLearnLanguage);

  const formalEnglishCert = useOnboardingStore((state) => state.formal_english_cert);
  const setFormalEnglishCert = useOnboardingStore((state) => state.setFormalEnglishCert);

  const addLanguage = () => {
    setLanguages([...languages, { language: '', proficiency: 'Basic' }]);
  };

  const removeLanguage = (index: number) => {
    const newLangs = [...languages];
    newLangs.splice(index, 1);
    setLanguages(newLangs);
  };

  const updateLanguage = (index: number, field: keyof SpokenLanguage, value: string) => {
    const newLangs = [...languages];
    newLangs[index] = { ...newLangs[index], [field]: value } as SpokenLanguage;
    setLanguages(newLangs);
  };

  const showEnglishCert = languages.some(
    l => l.language === 'English' && (l.proficiency === 'Fluent/C1+' || l.proficiency === 'Intermediate/B1')
  );

  const [hasCert, setHasCert] = useState<boolean | null>(null);

  useEffect(() => {
    if (!showEnglishCert) {
      setHasCert(null);
      setFormalEnglishCert(null);
    }
  }, [showEnglishCert, setFormalEnglishCert]);

  const handleContinue = () => {
    if (languages.length === 0 || languages.some(l => !l.language)) return;
    if (showEnglishCert && hasCert === null) return;
    if (showEnglishCert && hasCert === true && (!formalEnglishCert?.type || formalEnglishCert.type === 'None' || !formalEnglishCert.score)) return;

    if (showEnglishCert && hasCert === false) {
      setFormalEnglishCert({ type: 'None', score: null });
    }

    router.push('/onboarding/step-3');
  };

  const isComplete = languages.length > 0 && 
    languages.every(l => !!l.language) && 
    (!showEnglishCert || (hasCert === false) || (hasCert === true && formalEnglishCert?.type && formalEnglishCert?.type !== 'None' && formalEnglishCert?.score));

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
          What is your linguistic baseline?
        </motion.h2>
      </div>
      
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-8 w-full max-w-3xl mx-auto z-10"
      >
        <div className="flex flex-col gap-4">
          <label className="text-sm text-zinc-500 uppercase tracking-widest font-medium">Languages Spoken</label>
          
          <div className="flex flex-col gap-4">
            <AnimatePresence>
              {languages.map((lang, idx) => (
                <motion.div 
                  key={idx}
                  initial={{ opacity: 0, height: 0, scale: 0.95 }}
                  animate={{ opacity: 1, height: "auto", scale: 1 }}
                  exit={{ opacity: 0, height: 0, scale: 0.95 }}
                  transition={{ duration: 0.3 }}
                  className="flex flex-col md:flex-row gap-4 items-start md:items-center bg-white/[0.02] p-4 rounded-2xl border border-white/5"
                >
                  <div className="w-full md:w-1/3">
                    <LanguageCombobox 
                      value={lang.language} 
                      onChange={(val) => updateLanguage(idx, 'language', val)} 
                    />
                  </div>
                  
                  <div className="flex-1 flex flex-col sm:flex-row gap-2 w-full">
                    <div className="flex p-1 bg-white/[0.03] border border-white/10 rounded-full flex-1 h-[52px] items-center">
                      {proficiencies.map((prof) => {
                        const isSelected = lang.proficiency === prof;
                        return (
                          <button
                            key={prof}
                            onClick={() => updateLanguage(idx, 'proficiency', prof)}
                            className={cn(
                              "flex-1 py-1 px-2 text-xs md:text-sm font-medium transition-all duration-300 rounded-full h-full",
                              isSelected 
                                ? "bg-[#7C3AED] text-white shadow-[0_0_20px_rgba(124,58,237,0.4)]" 
                                : "text-zinc-400 hover:text-white hover:bg-white/5"
                            )}
                          >
                            {prof}
                          </button>
                        );
                      })}
                    </div>
                    <button 
                      onClick={() => removeLanguage(idx)}
                      className="flex-shrink-0 w-[52px] h-[52px] rounded-full border border-white/10 flex items-center justify-center text-zinc-500 hover:text-red-400 hover:border-red-400/30 hover:bg-red-400/10 transition-colors"
                      title="Remove Language"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            
            {languages.length === 0 && (
              <div className="text-center p-8 border border-dashed border-white/10 rounded-2xl text-zinc-500">
                No languages added yet.
              </div>
            )}

            <motion.button
              variants={itemVariants}
              onClick={addLanguage}
              className="self-start px-6 py-3 rounded-full border border-white/10 text-zinc-300 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2 text-sm font-medium backdrop-blur-md"
            >
              <Plus className="w-4 h-4" />
              Add Language
            </motion.button>
          </div>
        </div>

        <AnimatePresence>
          {showEnglishCert && (
            <motion.div
              initial={{ opacity: 0, height: 0, scale: 0.95 }}
              animate={{ opacity: 1, height: "auto", scale: 1 }}
              exit={{ opacity: 0, height: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col gap-4 p-6 rounded-2xl border border-white/10 bg-white/[0.02]"
            >
              <label className="text-sm text-zinc-500 uppercase tracking-widest font-medium">Do you hold a formal English certification?</label>
              <div className="flex p-1 bg-white/[0.03] border border-white/10 rounded-full w-full max-w-xs h-[52px]">
                <button
                  onClick={() => setHasCert(true)}
                  className={cn(
                    "flex-1 py-1 px-4 text-sm font-medium transition-all duration-300 rounded-full h-full",
                    hasCert === true ? "bg-[#7C3AED] text-white shadow-[0_0_20px_rgba(124,58,237,0.4)]" : "text-zinc-400 hover:text-white hover:bg-white/5"
                  )}
                >
                  Yes
                </button>
                <button
                  onClick={() => setHasCert(false)}
                  className={cn(
                    "flex-1 py-1 px-4 text-sm font-medium transition-all duration-300 rounded-full h-full",
                    hasCert === false ? "bg-[#7C3AED] text-white shadow-[0_0_20px_rgba(124,58,237,0.4)]" : "text-zinc-400 hover:text-white hover:bg-white/5"
                  )}
                >
                  No
                </button>
              </div>

              <AnimatePresence>
                {hasCert === true && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                    className="flex flex-col md:flex-row gap-4 mt-2 overflow-visible"
                  >
                    <div className="flex-1 overflow-visible z-50">
                      <SimpleDropdown 
                        options={certTypes} 
                        value={formalEnglishCert?.type && formalEnglishCert.type !== 'None' ? formalEnglishCert.type : null} 
                        onChange={(val) => setFormalEnglishCert({ ...formalEnglishCert, type: val as 'IELTS' | 'TOEFL' | 'Duolingo', score: formalEnglishCert?.score || null })}
                      />
                    </div>
                    <div className="flex-1">
                      <input
                        type="number"
                        placeholder="Score"
                        value={formalEnglishCert?.score || ''}
                        onChange={(e) => setFormalEnglishCert({ ...formalEnglishCert, type: formalEnglishCert?.type || 'IELTS', score: e.target.value ? parseFloat(e.target.value) : null })}
                        className="w-full rounded-xl bg-white/[0.03] border border-white/10 py-3 px-4 text-white placeholder-zinc-600 focus:border-[#7C3AED] focus:ring-1 focus:ring-[#7C3AED] outline-none transition-all duration-300 h-[46px]"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div variants={itemVariants} className="mt-2 p-6 rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur-md flex items-start gap-4 cursor-pointer hover:bg-white/[0.04] transition-colors" onClick={() => setWillLearnLanguage(!willLearnLanguage)}>
          <div className={cn(
            "mt-1 flex-shrink-0 w-6 h-6 rounded-md border flex items-center justify-center transition-all duration-300",
            willLearnLanguage ? "bg-[#7C3AED] border-[#7C3AED] text-white shadow-[0_0_15px_rgba(124,58,237,0.5)]" : "border-white/20 bg-black text-transparent"
          )}>
            <Check className="w-4 h-4" />
          </div>
          <p className="text-sm md:text-base text-zinc-300 leading-relaxed select-none">
            I am willing to learn a new language (e.g., German, Chinese) up to a B2 level if it guarantees a fully funded, tuition-free degree.
          </p>
        </motion.div>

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
