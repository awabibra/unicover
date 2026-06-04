'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FullUniversityPin } from '@/types/university'
import { usePipelineStore } from '@/store/usePipelineStore'
import { 
  Building2, GraduationCap, MapPin, 
  Users, BookOpen, Sparkles, Target, 
  Globe2, Wallet, Award, CheckCircle2,
  XCircle, Quote, TrendingUp
} from 'lucide-react'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const AnimatedCounter = ({ value, className }: { value: number, className?: string }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = value;
    if (start === end) {
      setCount(end);
      return;
    }
    const duration = 1500;
    const startTime = Date.now();
    
    const tick = () => {
      const now = Date.now();
      const progress = Math.min((now - startTime) / duration, 1);
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(easeProgress * end));
      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    };
    requestAnimationFrame(tick);
  }, [value]);

  return <span className={className}>{count}</span>;
}

const CircularProgress = ({ value, max, color, label, sublabel, formatValue }: { value: number, max: number, color: string, label: string, sublabel?: string, formatValue?: (val: number) => string }) => {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const percent = Math.min(Math.max(value / max, 0), 1);
  const offset = circumference - percent * circumference;

  return (
    <div className="relative flex flex-col items-center group cursor-default">
      <svg className="w-28 h-28 transform -rotate-90 drop-shadow-2xl" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={radius} className="stroke-white/5" strokeWidth="8" fill="transparent" />
        <motion.circle 
          cx="50" cy="50" r={radius}
          className={color}
          strokeWidth="8"
          strokeLinecap="round"
          fill="transparent"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.5, ease: "easeOut", delay: 0.3 }}
          style={{ strokeDasharray: circumference }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center -mt-6">
        <span className="text-[22px] font-black text-white tracking-tighter drop-shadow-md">
          <AnimatedCounter value={value} />{formatValue ? formatValue(value).replace(value.toString(), '') : ''}
        </span>
        {sublabel && <span className="text-[9px] uppercase font-bold text-zinc-500 tracking-widest -mt-1">{sublabel}</span>}
      </div>
      <div className="mt-3 text-[10px] font-bold uppercase tracking-widest text-zinc-500 group-hover:text-white transition-colors text-center">{label}</div>
    </div>
  )
}

const BentoBox = ({ children, className, index = 0 }: { children: React.ReactNode, className?: string, index?: number }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, type: "spring", stiffness: 300, damping: 30 }}
      className={cn("relative overflow-hidden rounded-[28px] bg-white/[0.02] border border-white/5 p-6 backdrop-blur-2xl group transition-all duration-500 hover:bg-white/[0.04] hover:border-white/10 hover:-translate-y-1 hover:shadow-2xl hover:shadow-white/5", className)}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-white/[0.08] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      <div className="relative z-10 h-full flex flex-col">{children}</div>
    </motion.div>
  )
}

const TuitionBar = ({ label, value, max, colorClass }: { label: string, value: number | null, max: number, colorClass: string }) => {
  const percent = value ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between items-end">
        <span className="text-xs font-bold uppercase tracking-widest text-zinc-500">{label}</span>
        <span className="text-lg font-black text-white">{value ? `€${(value/1000).toFixed(1)}k` : 'N/A'}</span>
      </div>
      <div className="h-3 w-full bg-black/40 rounded-full overflow-hidden border border-white/5 shadow-inner">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 1.2, delay: 0.2, ease: "easeOut" }}
          className={cn("h-full rounded-full shadow-[0_0_15px_rgba(255,255,255,0.3)]", colorClass)}
        />
      </div>
    </div>
  )
}

const Marquee = ({ items }: { items: string[] }) => {
  return (
    <div className="relative flex overflow-x-hidden w-full group mask-image-edges">
      <div className="animate-marquee whitespace-nowrap flex items-center gap-3 py-2">
        {items.concat(items).concat(items).map((item, idx) => (
          <span key={idx} className="text-[13px] px-5 py-2.5 rounded-full bg-white/[0.03] border border-white/10 text-zinc-300 font-semibold backdrop-blur-md whitespace-nowrap transition-all duration-300 hover:border-white/30 hover:bg-white/[0.08] hover:text-white cursor-default hover:scale-105 hover:shadow-[0_0_20px_rgba(255,255,255,0.1)]">
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}

interface Props {
  university: FullUniversityPin
  onClose: () => void
}

export default function DetailPanel({ university, onClose }: Props) {
  const { savedUniversities, addUniversity } = usePipelineStore()
  const isSaved = savedUniversities.some(u => u.id === university.id)
  
  const [activeTab, setActiveTab] = useState<'overview' | 'admissions' | 'campus'>('overview')

  const ecosystemDisplay = {
    'global_hub': 'Global Hub',
    'traditional_crucible': 'Traditional Crucible',
    'emerging_frontier': 'Emerging Frontier'
  }[university.ecosystem] || university.ecosystem

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'admissions', label: 'Admissions' },
    { id: 'campus', label: 'Campus Life' }
  ] as const

  let tuitionDom = university.annual_tuition_eur || 0;
  let tuitionInt = university.annual_tuition_eur || 0;
  
  let ibScore = 0;
  let gpaScore = 0;
  let natScore = 0;
  let aLevels: string[] = [];

  university.programs?.forEach(p => {
    if (p.tuition_domestic && p.tuition_domestic > tuitionDom) tuitionDom = p.tuition_domestic;
    if (p.tuition_international && p.tuition_international > tuitionInt) tuitionInt = p.tuition_international;
    if (p.admission_requirements) {
      if (p.admission_requirements['ib_diploma']) {
        const match = p.admission_requirements['ib_diploma'].match(/(\d+)/);
        if (match) ibScore = Math.max(ibScore, parseInt(match[1]));
      }
      if (p.admission_requirements['us_diploma']) {
        const match = p.admission_requirements['us_diploma'].match(/(\d+\.?\d*)/);
        if (match) gpaScore = Math.max(gpaScore, parseFloat(match[1]));
      }
      if (p.admission_requirements['national_curriculum']) {
        const match = p.admission_requirements['national_curriculum'].match(/(\d+)/);
        if (match) natScore = Math.max(natScore, parseInt(match[1]));
      }
      if (p.admission_requirements['british_a_levels']) {
         aLevels.push(p.admission_requirements['british_a_levels']);
      }
    }
  })
  
  aLevels = Array.from(new Set(aLevels));

  const maxTuition = Math.max(tuitionDom, tuitionInt, 50000); // 50k as baseline upper scale

  return (
    <>
      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-33.33%); }
        }
        .animate-marquee {
          animation: marquee 30s linear infinite;
        }
        .animate-marquee:hover {
          animation-play-state: paused;
        }
        .mask-image-edges {
          mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent);
          -webkit-mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent);
        }
      `}</style>

      <motion.div
        initial={{ x: '120%', opacity: 0, scale: 0.95 }}
        animate={{ x: 0, opacity: 1, scale: 1 }}
        exit={{ x: '120%', opacity: 0, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 350, damping: 35 }}
        className="fixed right-3 top-4 bottom-4 w-[42vw] min-w-[550px] max-w-[850px] z-50 flex flex-col rounded-[40px] overflow-hidden shadow-[0_0_100px_rgba(0,0,0,0.8)] border border-white/[0.08]"
        style={{ fontFamily: 'var(--font-geist-sans)' }}
      >
        {/* Immersive Background Canvas */}
        <div className="absolute inset-0 z-0 bg-zinc-950">
          <img 
            src={university.image_url || `https://picsum.photos/seed/${university.slug}/1200/800`} 
            alt=""
            className="w-full h-full object-cover saturate-[1.5] opacity-30 scale-110"
            style={{ filter: 'blur(80px)' }}
          />
          <div className="absolute inset-0 bg-black/40 mix-blend-multiply" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/60 to-zinc-950/95" />
        </div>

        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 w-10 h-10 rounded-full flex items-center justify-center z-50 transition-all duration-300 hover:bg-white/20 hover:scale-110 active:scale-95 group border border-white/10 backdrop-blur-xl shadow-xl"
          style={{ background: 'rgba(0,0,0,0.4)' }}
        >
          <span className="text-[24px] leading-none text-zinc-400 group-hover:text-white transition-colors">×</span>
        </button>

        {/* The Hero Media */}
        <div className="relative w-full h-[360px] shrink-0 z-10 overflow-hidden">
          <div 
            className="absolute inset-0 transition-transform duration-1000 hover:scale-105"
            style={{
              maskImage: 'linear-gradient(to bottom, black 50%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 50%, transparent 100%)'
            }}
          >
            <img 
              src={university.image_url || `https://picsum.photos/seed/${university.slug}/1200/800`} 
              alt={university.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                e.currentTarget.parentElement!.style.background = 'linear-gradient(135deg, #4c1d95 0%, #09090b 100%)';
              }}
            />
          </div>
          
          <div className="absolute bottom-10 left-10 w-[400px] h-[200px] bg-violet-500/20 rounded-full blur-[100px] pointer-events-none z-0 mix-blend-screen" />
          
          <div className="absolute bottom-6 left-8 right-8 z-10 flex flex-col justify-end">
            <div className="flex flex-wrap gap-2 mb-4">
              {university.global_ranking && university.global_ranking !== 9999 && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold tracking-wide bg-amber-500/20 border border-amber-500/30 text-amber-300 backdrop-blur-xl shadow-[0_0_20px_rgba(245,158,11,0.2)]">
                  <Award size={14} /> QS World #{university.global_ranking}
                </div>
              )}
              {university.matchScore !== undefined && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold tracking-wide bg-violet-500/20 border border-violet-500/30 text-violet-300 backdrop-blur-xl shadow-[0_0_20px_rgba(139,92,246,0.2)]">
                  <Target size={14} /> {university.matchScore}% Match
                </div>
              )}
            </div>
            <h2 className="text-[44px] font-black tracking-tight leading-[1.05] mb-2 text-white drop-shadow-2xl">
              {university.name}
            </h2>
            <div className="flex items-center gap-2 text-[15px] font-semibold text-zinc-300 drop-shadow-lg">
              <MapPin size={16} className="text-violet-400" /> {university.country}
            </div>
          </div>
        </div>

        {/* Sticky Tabs */}
        <div className="sticky top-0 z-20 flex items-center px-8 gap-8 shrink-0 border-b border-white/5 bg-zinc-950/30 backdrop-blur-3xl shadow-lg">
          {tabs.map(tab => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative h-[68px] text-[15px] font-bold transition-all duration-300 flex items-center justify-center",
                  isActive ? "text-white" : "text-zinc-500 hover:text-zinc-300"
                )}
              >
                {tab.label}
                {isActive && (
                   <motion.div
                   layoutId="activeTabIndicator"
                   className="absolute bottom-0 left-0 right-0 h-[3px] bg-white rounded-t-full shadow-[0_-4px_15px_rgba(255,255,255,0.7)]"
                   transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                 />
                )}
              </button>
            )
          })}
        </div>

        {/* Content Area */}
        <div className="flex-grow overflow-y-auto overflow-x-hidden scrollbar-hide relative z-10 px-8 py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="flex flex-col gap-6"
            >
              {activeTab === 'overview' && (
                <>
                  {university.known_for && university.known_for.length > 0 && (
                    <div className="w-full -mx-4 px-4">
                       <Marquee items={university.known_for} />
                    </div>
                  )}

                  <BentoBox index={0}>
                    <h3 className="text-[11px] uppercase tracking-widest font-black mb-4 flex items-center gap-2 text-zinc-500">
                      <Building2 size={16} className="text-zinc-400" /> The Institution
                    </h3>
                    <p className="text-[16px] leading-[1.8] text-zinc-300 font-medium">
                      {university.overview_description || `A highly prestigious institution located in ${university.city}. Detailed description not yet synchronized.`}
                    </p>
                  </BentoBox>

                  <div className="grid grid-cols-2 gap-6">
                    {university.pros && university.pros.length > 0 && (
                       <BentoBox index={1} className="!bg-emerald-500/5 !border-emerald-500/10 hover:!border-emerald-500/30">
                          <h3 className="text-[12px] uppercase tracking-widest font-black mb-5 flex items-center gap-2 text-emerald-400">
                            <CheckCircle2 size={16} /> Advantages
                          </h3>
                          <ul className="space-y-4">
                            {university.pros.map((pro, idx) => (
                               <li key={idx} className="flex items-start gap-3 text-[14px] leading-relaxed text-zinc-300 font-medium">
                                 <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500/50 shrink-0 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                                 {pro}
                               </li>
                            ))}
                          </ul>
                       </BentoBox>
                    )}
                    
                    {university.cons && university.cons.length > 0 && (
                       <BentoBox index={2} className="!bg-rose-500/5 !border-rose-500/10 hover:!border-rose-500/30">
                          <h3 className="text-[12px] uppercase tracking-widest font-black mb-5 flex items-center gap-2 text-rose-400">
                            <XCircle size={16} /> Drawbacks
                          </h3>
                          <ul className="space-y-4">
                            {university.cons.map((con, idx) => (
                               <li key={idx} className="flex items-start gap-3 text-[14px] leading-relaxed text-zinc-300 font-medium">
                                 <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-rose-500/50 shrink-0 shadow-[0_0_8px_rgba(244,63,94,0.8)]" />
                                 {con}
                               </li>
                            ))}
                          </ul>
                       </BentoBox>
                    )}
                  </div>
                </>
              )}

              {activeTab === 'admissions' && (
                <>
                  {/* Apple Fitness Style Rings */}
                  <div className="flex justify-around items-center py-6 px-4 bg-white/[0.01] rounded-[32px] border border-white/5 backdrop-blur-md mb-2">
                    <CircularProgress 
                      value={university.acceptance_rate || 15} 
                      max={100} 
                      color={university.acceptance_rate && university.acceptance_rate < 20 ? "stroke-rose-500" : "stroke-emerald-400"} 
                      label="Acceptance" 
                      sublabel="Rate"
                      formatValue={(v) => `${v}%`}
                    />
                    {ibScore > 0 && (
                      <CircularProgress 
                        value={ibScore} 
                        max={45} 
                        color="stroke-violet-400" 
                        label="IB Req" 
                        sublabel="Out of 45"
                      />
                    )}
                    {gpaScore > 0 && (
                      <CircularProgress 
                        value={gpaScore} 
                        max={4.0} 
                        color="stroke-blue-400" 
                        label="GPA Req" 
                        sublabel="Out of 4.0"
                      />
                    )}
                  </div>

                  {/* Tuition Apple Card Style */}
                  <BentoBox index={1} className="col-span-12 group overflow-hidden relative">
                    <div className="absolute top-0 right-0 -mr-16 -mt-16 w-48 h-48 bg-emerald-500/10 rounded-full blur-[80px] transition-all duration-700 group-hover:bg-emerald-500/20" />
                    <h3 className="text-[11px] uppercase tracking-widest font-black mb-6 flex items-center gap-2 text-emerald-400/80">
                      <Wallet size={16} /> Cost Breakdown
                    </h3>
                    <div className="space-y-6">
                      <TuitionBar 
                        label="Domestic Tuition" 
                        value={tuitionDom} 
                        max={maxTuition} 
                        colorClass="bg-gradient-to-r from-emerald-600 to-emerald-400" 
                      />
                      <TuitionBar 
                        label="International Tuition" 
                        value={tuitionInt} 
                        max={maxTuition} 
                        colorClass="bg-gradient-to-r from-teal-600 to-cyan-400" 
                      />
                    </div>
                  </BentoBox>

                  {/* A-Levels Badges */}
                  {aLevels.length > 0 && (
                    <BentoBox index={2} className="col-span-12">
                      <h3 className="text-[11px] uppercase tracking-widest font-black mb-4 flex items-center gap-2 text-zinc-500">
                        <BookOpen size={16} className="text-zinc-400" /> A-Levels Expected
                      </h3>
                      <div className="flex flex-wrap gap-3">
                        {aLevels.map((lvl, idx) => (
                           <div key={idx} className="relative px-6 py-3 rounded-2xl bg-gradient-to-b from-zinc-800 to-zinc-950 border border-zinc-700 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)] overflow-hidden group-hover:border-zinc-500 transition-colors">
                             <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/0 translate-x-[-100%] animate-[shimmer_2.5s_infinite]" />
                             <span className="relative z-10 text-lg font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-b from-white to-zinc-400">
                               {lvl}
                             </span>
                           </div>
                        ))}
                      </div>
                    </BentoBox>
                  )}

                  <BentoBox index={3} className="col-span-12">
                    <h3 className="text-[11px] uppercase tracking-widest font-black mb-4 flex items-center gap-2 text-zinc-500">
                      <Target size={16} className="text-zinc-400" /> General Requirements
                    </h3>
                    <p className="text-[15px] leading-relaxed text-zinc-300 font-medium">
                      {university.requirements_summary || 'Detailed requirements will be tailored based on your selected program and curriculum. Expect competitive thresholds typical for global institutions.'}
                    </p>
                  </BentoBox>
                </>
              )}

              {activeTab === 'campus' && (
                <>
                  {university.student_sentiment_score && (
                    <BentoBox index={0} className="col-span-12 group overflow-hidden relative !p-8 border-violet-500/20 bg-violet-500/[0.02]">
                      <div className="absolute top-0 right-0 w-64 h-64 bg-violet-500/20 rounded-full blur-[100px] transition-all duration-700 group-hover:bg-violet-500/30" />
                      <div className="relative z-10 flex items-center justify-between">
                        <div>
                          <h3 className="text-[11px] uppercase tracking-widest font-black text-violet-400 mb-2">Community Pulse</h3>
                          <p className="text-[15px] font-medium text-zinc-400">Global Sentiment Score</p>
                        </div>
                        <div className="text-[80px] font-black tracking-tighter leading-none text-transparent bg-clip-text bg-gradient-to-b from-white to-white/50 drop-shadow-[0_0_30px_rgba(255,255,255,0.2)]">
                          <AnimatedCounter value={university.student_sentiment_score} />
                        </div>
                      </div>
                    </BentoBox>
                  )}
                
                  {university.student_quotes && university.student_quotes.length > 0 && (
                    <div className="flex flex-col gap-4">
                      <h3 className="text-[11px] uppercase tracking-widest font-black flex items-center gap-2 text-zinc-500 mt-2">
                        <Quote size={16} className="text-zinc-400" /> Student Voices
                      </h3>
                      {university.student_quotes.map((quote, idx) => (
                        <BentoBox key={idx} index={idx + 1} className="!p-6 !rounded-3xl hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(0,0,0,0.5)] transition-all duration-500">
                          <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center shrink-0 shadow-lg shadow-violet-500/20 border border-white/10">
                              <span className="text-white font-black text-lg">S</span>
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-1.5 mb-1.5">
                                <span className="text-[15px] font-black text-white">Verified Student</span>
                                <CheckCircle2 size={16} className="text-blue-400" />
                                <span className="text-[13px] text-zinc-500 ml-1 font-medium">• {quote.theme}</span>
                              </div>
                              <p className="text-[16px] leading-[1.7] text-zinc-300 font-medium">
                                {quote.summary}
                              </p>
                            </div>
                          </div>
                        </BentoBox>
                      ))}
                    </div>
                  )}

                  <BentoBox index={4}>
                    <h3 className="text-[11px] uppercase tracking-widest font-black mb-4 flex items-center gap-2 text-zinc-500">
                      <TrendingUp size={16} className="text-zinc-400" /> Cost of Living & Atmosphere
                    </h3>
                    <p className="text-[15px] leading-[1.8] text-zinc-300 font-medium mb-6">
                      {university.cost_of_living_summary || `Living in ${university.city} offers a mix of experiences. Data specifically tailored for this region is currently being mapped.`}
                    </p>
                    <p className="text-[15px] leading-[1.8] text-zinc-300 font-medium">
                      {university.atmosphere || `The campus life is deeply integrated with the culture of ${university.city}, combining rigorous academics with extensive extracurricular opportunities.`}
                    </p>
                  </BentoBox>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Action Footer */}
        <div className="p-8 shrink-0 border-t border-white/10 bg-zinc-950/50 backdrop-blur-3xl relative overflow-hidden z-20">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-white/5 rounded-full blur-[60px] pointer-events-none" />
          
          <motion.button 
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              if (!isSaved)
                addUniversity({
                  id: university.id,
                  name: university.name,
                  matchPercentage: university.matchScore ?? 0,
                  image:
                    university.image_url ??
                    `https://picsum.photos/seed/${university.slug}/800/600`,
                })
            }}
            className={cn(
              "relative w-full h-[64px] text-[17px] font-black rounded-[24px] transition-all duration-500 flex items-center justify-center gap-3",
              isSaved 
                ? "bg-white/5 border border-white/10 text-zinc-500 cursor-default" 
                : "bg-white text-black hover:bg-zinc-200 shadow-[0_0_50px_rgba(255,255,255,0.2)] hover:shadow-[0_0_80px_rgba(255,255,255,0.3)]"
            )}
          >
            {isSaved ? (
               <>Saved to Pipeline <CheckCircle2 size={20} className="text-emerald-500" /></>
            ) : (
               'Add to Pipeline'
            )}
          </motion.button>
        </div>
      </motion.div>
    </>
  )
}
