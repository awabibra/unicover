"use client";

import { useState, Fragment, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useOnboardingStore } from "@/store/useOnboardingStore";
import { Combobox, Listbox, Transition } from '@headlessui/react';
import { ChevronDown } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { CurriculumType, StandardizedTest } from "@/types/university";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const subjects = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Computer Science",
  "Literature",
  "History",
  "Economics"
];

const curriculums: CurriculumType[] = [
  'IB Diploma', 
  'British A-Levels/IGCSE', 
  'US High School Diploma (GPA)', 
  'National Curriculum (Percentage %)', 
  'European (Abitur/Matura)', 
  'French Baccalauréat'
];

const undergradRegions = [
  'US / Canada',
  'UK / Commonwealth',
  'Europe (Bologna System)',
  'Middle East / Asia / Other'
];

const ukGrades = [
  'First-Class Honours (1st)', 
  'Upper Second-Class (2:1)', 
  'Lower Second-Class (2:2)', 
  'Third-Class', 
  'Pass'
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 20 } }
};

const CustomSlider = ({ 
  min, max, step, value, onChange, labelFormat = (val: number) => val.toString(), title = "Academic Score"
}: { 
  min: number, max: number, step: number, value: number, onChange: (val: number) => void, labelFormat?: (val: number) => string, title?: string
}) => {
  const sliderRef = useRef<HTMLDivElement>(null);

  const handleDrag = (clientX: number) => {
    if (!sliderRef.current) return;
    const rect = sliderRef.current.getBoundingClientRect();
    const percent = Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1);
    const rawVal = min + percent * (max - min);
    const steppedVal = Math.round(rawVal / step) * step;
    onChange(Number(steppedVal.toFixed(2)));
  };

  const onPointerDown = (e: React.PointerEvent) => {
    handleDrag(e.clientX);
    const onPointerMove = (ev: PointerEvent) => handleDrag(ev.clientX);
    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div className="flex flex-col items-center w-full mt-8">
      <div className="flex flex-col items-center mb-6">
        <span className="text-sm text-zinc-500 uppercase tracking-widest mb-2 font-medium">{title}</span>
        <motion.span 
          key={value}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-6xl font-light text-white tracking-tighter"
        >
          {labelFormat(value)}
        </motion.span>
      </div>

      <div 
        ref={sliderRef}
        onPointerDown={onPointerDown}
        className="relative w-full h-2 bg-white/10 rounded-full cursor-pointer group select-none touch-none"
      >
        <div 
          className="absolute top-0 left-0 h-full bg-[#7C3AED] rounded-full pointer-events-none"
          style={{ width: `${percentage}%` }}
        />
        <div 
          className="absolute top-1/2 -translate-y-1/2 w-6 h-6 bg-white rounded-full shadow-[0_0_15px_rgba(124,58,237,0.5)] group-active:scale-110 transition-transform pointer-events-none"
          style={{ left: `calc(${percentage}% - 12px)` }}
        />
      </div>
      <div className="flex justify-between w-full mt-3 text-xs text-zinc-600 font-medium select-none">
        <span>{labelFormat(min)}</span>
        <span>{labelFormat(max)}</span>
      </div>
    </div>
  );
};

function SimpleDropdown({ value, onChange, label, options }: { value: string | null, onChange: (val: string) => void, label: string, options: string[] }) {
  return (
    <Listbox value={value} onChange={onChange}>
      <div className="relative w-full">
        <Listbox.Button className="relative w-full cursor-pointer rounded-xl bg-white/[0.03] border border-white/10 text-left shadow-[0_0_15px_rgba(255,255,255,0.05)] py-[14px] pl-4 pr-10 text-base leading-5 text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-[#7C3AED] group">
          <span className={cn("block truncate", !value && "text-zinc-500")}>{value || `Select ${label.toLowerCase()}...`}</span>
          <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4">
            <ChevronDown className="h-5 w-5 text-zinc-400 group-hover:text-white transition-colors" aria-hidden="true" />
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
                    "relative cursor-pointer select-none py-3 pl-4 pr-4 transition-colors",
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


export default function OnboardingStep4() {
  const router = useRouter();
  
  const degreeLevel = useOnboardingStore((state) => state.degree_level);
  
  // Bachelor's State
  const curriculum = useOnboardingStore((state) => state.curriculum);
  const setCurriculum = useOnboardingStore((state) => state.setCurriculum);
  const academicScore = useOnboardingStore((state) => state.academic_score);
  const setAcademicScore = useOnboardingStore((state) => state.setAcademicScore);
  const academicGrades = useOnboardingStore((state) => state.academic_grades);
  const setAcademicGrades = useOnboardingStore((state) => state.setAcademicGrades);

  // Postgrad State
  const undergradRegion = useOnboardingStore((state) => state.undergrad_region);
  const setUndergradRegion = useOnboardingStore((state) => state.setUndergradRegion);
  const undergradGrade = useOnboardingStore((state) => state.undergrad_grade);
  const setUndergradGrade = useOnboardingStore((state) => state.setUndergradGrade);

  const standardizedTest = useOnboardingStore((state) => state.standardized_test);
  const setStandardizedTest = useOnboardingStore((state) => state.setStandardizedTest);

  const selectedSubjects = useOnboardingStore((state) => state.strongest_subjects);
  const setStrongestSubjects = useOnboardingStore((state) => state.setStrongestSubjects);

  const [query, setQuery] = useState('');
  const [hasTest, setHasTest] = useState<boolean | null>(null);

  const isBachelor = degreeLevel === "Bachelor's";
  const testOptions = isBachelor ? ['SAT', 'ACT'] : ['GRE', 'GMAT'];
  const testLabel = isBachelor ? "Have you taken the SAT or ACT?" : "Have you taken the GRE or GMAT?";

  useEffect(() => {
    if (standardizedTest?.type && standardizedTest.type !== 'None') {
      setHasTest(true);
    }
  }, [standardizedTest]);

  const filteredCurriculums = query === ''
    ? curriculums
    : curriculums.filter((curr) =>
        curr.toLowerCase().replace(/\s+/g, '').includes(query.toLowerCase().replace(/\s+/g, ''))
      );

  const toggleSubject = (subject: string) => {
    setStrongestSubjects(
      selectedSubjects.includes(subject) 
        ? selectedSubjects.filter(s => s !== subject)
        : [...selectedSubjects, subject]
    );
  };

  const handleContinue = () => {
    if (isBachelor) {
      if (!curriculum) return;
      if (curriculum === 'British A-Levels/IGCSE' && academicGrades.filter(g => g).length !== 3) return;
      if (curriculum !== 'British A-Levels/IGCSE' && (academicScore === null || isNaN(academicScore))) return;
    } else {
      if (!undergradRegion) return;
      if (!undergradGrade) return;
    }

    if (hasTest === null) return;
    if (hasTest === true && (!standardizedTest?.type || standardizedTest.type === 'None' || !standardizedTest.score)) return;

    if (hasTest === false) {
      setStandardizedTest({ type: 'None', score: null });
    }

    if (selectedSubjects.length === 0) return;
    
    router.push('/onboarding/step-5');
  };

  const isComplete = (
    (isBachelor && curriculum && (curriculum === 'British A-Levels/IGCSE' ? academicGrades.filter(g => g).length === 3 : academicScore !== null)) ||
    (!isBachelor && undergradRegion && undergradGrade)
  ) && (
    hasTest === false || (hasTest === true && standardizedTest?.type && standardizedTest.type !== 'None' && standardizedTest?.score)
  ) && selectedSubjects.length > 0;

  const renderBachelorInput = () => {
    if (!curriculum) return null;

    if (curriculum === 'British A-Levels/IGCSE') {
      const options = ['A*', 'A', 'B', 'C', 'D', 'E'];
      
      const setGrade = (index: number, grade: string) => {
        const newGrades = [...academicGrades];
        while(newGrades.length < 3) newGrades.push('');
        newGrades[index] = grade;
        setAcademicGrades(newGrades);
      };

      const currentGrades = academicGrades.length === 3 ? academicGrades : ['', '', ''];

      return (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="flex flex-col gap-6 mt-8 w-full max-w-lg mx-auto"
        >
          {[1, 2, 3].map((num, idx) => (
            <div key={num} className="flex flex-col gap-2">
              <label className="text-xs text-zinc-500 uppercase tracking-widest font-medium text-left">Subject {num}</label>
              <div className="flex p-1 bg-white/[0.03] border border-white/10 rounded-xl h-14 items-center">
                {options.map((opt) => {
                  const isSelected = currentGrades[idx] === opt;
                  return (
                    <button
                      key={opt}
                      onClick={() => setGrade(idx, opt)}
                      className={cn(
                        "flex-1 py-1 px-2 text-sm md:text-base font-medium transition-all duration-300 rounded-lg h-full",
                        isSelected 
                          ? "bg-[#7C3AED] text-white shadow-[0_0_20px_rgba(124,58,237,0.4)]" 
                          : "text-zinc-400 hover:text-white hover:bg-white/5"
                      )}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </motion.div>
      );
    }

    let minVal = 0;
    let maxVal = 100;
    let step = 1;
    let labelFormat = (val: number) => val.toString();

    if (curriculum === 'US High School Diploma (GPA)') {
      minVal = 0.0; maxVal = 4.0; step = 0.1;
      labelFormat = (val: number) => val.toFixed(1);
    } else if (curriculum === 'IB Diploma') {
      minVal = 20; maxVal = 45; step = 1;
    } else if (curriculum === 'National Curriculum (Percentage %)') {
      minVal = 0; maxVal = 100; step = 1;
      labelFormat = (val: number) => `${val}%`;
    } else if (curriculum === 'French Baccalauréat') {
      minVal = 0; maxVal = 20; step = 0.1;
      labelFormat = (val: number) => val.toFixed(1);
    } else if (curriculum === 'European (Abitur/Matura)') {
      minVal = 1.0; maxVal = 6.0; step = 0.1;
      labelFormat = (val: number) => val.toFixed(1);
    }

    return (
      <motion.div 
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: "auto" }}
        className="flex flex-col gap-3 mt-4"
      >
        <CustomSlider 
          min={minVal} 
          max={maxVal} 
          step={step} 
          value={academicScore !== null ? academicScore : maxVal} 
          onChange={(val) => setAcademicScore(val)}
          labelFormat={labelFormat}
        />
      </motion.div>
    );
  };

  const renderPostgradInput = () => {
    if (!undergradRegion) return null;

    if (undergradRegion === 'UK / Commonwealth') {
      return (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="mt-6"
        >
          <label className="block text-sm text-zinc-500 uppercase tracking-widest mb-3 font-medium text-center">Undergraduate Final Grade/Class</label>
          <SimpleDropdown 
            label="Grade"
            options={ukGrades}
            value={typeof undergradGrade === 'string' ? undergradGrade : null}
            onChange={(val) => setUndergradGrade(val)}
          />
        </motion.div>
      );
    }

    let minVal = 0;
    let maxVal = 100;
    let step = 1;
    let labelFormat = (val: number) => val.toString();

    if (undergradRegion === 'US / Canada') {
      minVal = 0.0; maxVal = 4.33; step = 0.1;
      labelFormat = (val: number) => val.toFixed(1);
    } else if (undergradRegion === 'Europe (Bologna System)') {
      minVal = 1.0; maxVal = 5.0; step = 0.1;
      labelFormat = (val: number) => val.toFixed(1);
    } else if (undergradRegion === 'Middle East / Asia / Other') {
      minVal = 0; maxVal = 100; step = 1;
      labelFormat = (val: number) => `${val}%`;
    }

    return (
      <motion.div 
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: "auto" }}
        className="flex flex-col gap-3 mt-4"
      >
        <CustomSlider 
          title="Undergraduate Final Grade"
          min={minVal} 
          max={maxVal} 
          step={step} 
          value={typeof undergradGrade === 'number' ? undergradGrade : maxVal} 
          onChange={(val) => setUndergradGrade(val)}
          labelFormat={labelFormat}
        />
      </motion.div>
    );
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen bg-[#0A0A0A] text-zinc-400 flex flex-col items-center justify-center p-6 relative overflow-hidden pb-32"
    >
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#7C3AED]/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="text-center mb-12 z-10 w-full max-w-2xl mx-auto flex flex-col items-center mt-10">
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="text-4xl md:text-5xl font-bold text-white mb-12 tracking-tight"
        >
          {isBachelor ? "Where are you starting from?" : "Your academic foundation."}
        </motion.h1>

        <div className="w-full max-w-md mb-8 text-left z-30">
          {isBachelor ? (
            <>
              <label className="block text-sm text-zinc-500 uppercase tracking-widest mb-3 font-medium text-center">High School Curriculum</label>
              <Combobox value={curriculum} onChange={(val) => {
                setCurriculum(val);
                if (val === 'US High School Diploma (GPA)') setAcademicScore(3.5);
                else if (val === 'IB Diploma') setAcademicScore(38);
                else if (val === 'National Curriculum (Percentage %)') setAcademicScore(92);
                else if (val === 'French Baccalauréat') setAcademicScore(16);
                else if (val === 'European (Abitur/Matura)') setAcademicScore(2.0);
                else setAcademicScore(null);
                
                if (val === 'British A-Levels/IGCSE') setAcademicGrades(['', '', '']);
                else setAcademicGrades([]);
              }}>
                <div className="relative mt-1">
                  <div className="relative w-full cursor-text rounded-xl bg-white/[0.03] border border-white/10 text-left shadow-[0_0_15px_rgba(255,255,255,0.05)] focus-within:border-[#7C3AED] focus-within:ring-1 focus-within:ring-[#7C3AED] transition-colors flex items-center group hover:bg-white/10 h-14">
                    <Combobox.Input
                      className="w-full h-full border-none pl-4 pr-10 text-base leading-5 text-white bg-transparent outline-none placeholder-zinc-500 focus:ring-0"
                      displayValue={(curr: string | null) => curr || ''}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Select curriculum..."
                    />
                    <Combobox.Button className="absolute inset-y-0 right-0 flex items-center pr-4">
                      <ChevronDown className="h-5 w-5 text-zinc-400 group-hover:text-white transition-colors" aria-hidden="true" />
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
                      {filteredCurriculums.length === 0 && query !== '' ? (
                        <div className="relative cursor-default select-none py-2 px-4 text-zinc-500">
                          Nothing found.
                        </div>
                      ) : (
                        filteredCurriculums.map((curr, idx) => (
                          <Combobox.Option
                            key={idx}
                            className={({ active }) =>
                              cn(
                                "relative cursor-pointer select-none py-3 pl-4 pr-4 transition-colors",
                                active ? "bg-[#7C3AED]/20 text-white" : "text-zinc-400"
                              )
                            }
                            value={curr}
                          >
                            {({ selected }) => (
                              <span className={cn("block truncate", selected ? "font-medium text-[#7C3AED]" : "font-normal")}>
                                {curr}
                              </span>
                            )}
                          </Combobox.Option>
                        ))
                      )}
                    </Combobox.Options>
                  </Transition>
                </div>
              </Combobox>
              <AnimatePresence mode="wait">
                {renderBachelorInput()}
              </AnimatePresence>
            </>
          ) : (
            <>
              <label className="block text-sm text-zinc-500 uppercase tracking-widest mb-3 font-medium text-center">Undergraduate University Region</label>
              <SimpleDropdown 
                label="Region"
                options={undergradRegions}
                value={undergradRegion}
                onChange={(val) => {
                  setUndergradRegion(val);
                  setUndergradGrade(null);
                }}
              />
              <AnimatePresence mode="wait">
                {renderPostgradInput()}
              </AnimatePresence>
            </>
          )}
        </div>

        {/* Standardized Test Toggle */}
        <div className="w-full max-w-md z-20 mt-4">
          <div className="flex flex-col gap-4 p-6 rounded-2xl border border-white/10 bg-white/[0.02]">
            <label className="text-sm text-zinc-500 uppercase tracking-widest font-medium text-center">{testLabel}</label>
            <div className="flex p-1 bg-white/[0.03] border border-white/10 rounded-full w-full h-[52px] mx-auto">
              <button
                onClick={() => setHasTest(true)}
                className={cn(
                  "flex-1 py-1 px-4 text-sm font-medium transition-all duration-300 rounded-full h-full",
                  hasTest === true ? "bg-[#7C3AED] text-white shadow-[0_0_20px_rgba(124,58,237,0.4)]" : "text-zinc-400 hover:text-white hover:bg-white/5"
                )}
              >
                Yes
              </button>
              <button
                onClick={() => setHasTest(false)}
                className={cn(
                  "flex-1 py-1 px-4 text-sm font-medium transition-all duration-300 rounded-full h-full",
                  hasTest === false ? "bg-[#7C3AED] text-white shadow-[0_0_20px_rgba(124,58,237,0.4)]" : "text-zinc-400 hover:text-white hover:bg-white/5"
                )}
              >
                No
              </button>
            </div>

            <AnimatePresence>
              {hasTest === true && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                  className="flex flex-col sm:flex-row gap-4 mt-2"
                >
                  <div className="flex-1 z-30">
                    <SimpleDropdown 
                      label="Test"
                      options={testOptions} 
                      value={standardizedTest?.type && standardizedTest.type !== 'None' ? standardizedTest.type : null} 
                      onChange={(val) => setStandardizedTest({ ...standardizedTest, type: val as any, score: standardizedTest?.score || null })}
                    />
                  </div>
                  <div className="flex-1">
                    <input
                      type="number"
                      placeholder="Score"
                      value={standardizedTest?.score || ''}
                      onChange={(e) => setStandardizedTest({ ...standardizedTest, type: standardizedTest?.type as any, score: e.target.value ? parseFloat(e.target.value) : null })}
                      className="w-full rounded-xl bg-white/[0.03] border border-white/10 py-[14px] px-4 text-white placeholder-zinc-600 focus:border-[#7C3AED] focus:ring-1 focus:ring-[#7C3AED] outline-none transition-all duration-300 shadow-[0_0_15px_rgba(255,255,255,0.05)] text-base h-[52px]"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>


        {/* Subjects Grid */}
        <div className="w-full mt-12 z-10">
          <span className="block text-sm text-zinc-500 uppercase tracking-widest mb-6 font-medium text-center">Strongest Subjects</span>
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="flex flex-wrap justify-center gap-3 md:gap-4 max-w-3xl mx-auto"
          >
            {subjects.map((subject) => {
              const isSelected = selectedSubjects.includes(subject);
              
              return (
                <motion.button
                  key={subject}
                  variants={itemVariants}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => toggleSubject(subject)}
                  className={cn(
                    "rounded-full px-6 py-3 text-sm md:text-base border backdrop-blur-md cursor-pointer outline-none transition-all duration-300",
                    !isSelected && "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white hover:border-white/30 hover:bg-white/10",
                    isSelected && "bg-[#7C3AED] border-[#7C3AED] text-white shadow-[0_0_20px_rgba(124,58,237,0.4)]"
                  )}
                >
                  {subject}
                </motion.button>
              );
            })}
          </motion.div>
        </div>
      </div>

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
