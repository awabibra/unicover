'use client'

import { motion } from 'framer-motion'
import { UniversityPin } from '@/types/university'

interface Props {
  university: UniversityPin
}

export default function HoverTooltip({ university }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 4 }}
      transition={{ duration: 0.15, ease: 'easeOut' }}
      className="absolute bottom-[50%] mb-[12px] whitespace-nowrap z-50 flex flex-col items-center pointer-events-none"
      style={{ fontFamily: 'var(--font-geist-sans)' }}
    >
      <div 
        className="px-[16px] py-[12px] rounded-[12px]"
        style={{
          background: 'rgba(10,10,10,0.95)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255,255,255,0.1)'
        }}
      >
        <div className="flex items-center gap-[8px] mb-[4px]">
          <span className="text-[14px] font-medium" style={{ color: '#ffffff' }}>{university.name}</span>
          {university.global_ranking && university.global_ranking !== 9999 && (
            <span className="text-[10px] px-[8px] py-[2px] rounded-full font-medium" style={{ background: '#f59e0b', color: '#ffffff' }}>
              QS #{university.global_ranking}
            </span>
          )}
          {university.matchScore !== undefined && (
            <span className="text-[10px] px-[8px] py-[2px] rounded-full font-medium" style={{ background: '#7C3AED', color: '#ffffff' }}>
              {university.matchScore}%
            </span>
          )}
        </div>
        <div className="text-[12px] text-zinc-400 mt-[2px] leading-tight">
          {university.country}
        </div>
      </div>
    </motion.div>
  )
}
