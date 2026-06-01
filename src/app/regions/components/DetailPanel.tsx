'use client'

import { motion } from 'framer-motion'
import { usePipelineStore } from '@/store/usePipelineStore'
import { UniversityPin } from '@/types/university'

type FullUniversityPin = UniversityPin & {
  acceptance_rate: number | null
  annual_tuition_eur: number | null
  ecosystem: string
  rigor: string
  core_disciplines: string[]
  image_url: string | null
}

interface Props {
  university: FullUniversityPin
  onClose: () => void
}

export default function DetailPanel({ university, onClose }: Props) {
  const { savedUniversities, addUniversity } = usePipelineStore()
  const isSaved = savedUniversities.some(u => u.id === university.id)
  
  const ecosystemDisplay = {
    'global_hub': 'Global Hub',
    'traditional_crucible': 'Traditional Crucible',
    'emerging_frontier': 'Emerging Frontier'
  }[university.ecosystem] || university.ecosystem

  return (
    <motion.div
      initial={{ x: 420 }}
      animate={{ x: 0 }}
      exit={{ x: 420 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="fixed right-0 top-[64px] w-[420px] z-50 flex flex-col border-l"
      style={{ 
        height: 'calc(100vh - 64px)', 
        background: '#111111', 
        borderColor: 'rgba(255,255,255,0.08)',
        fontFamily: 'var(--font-geist-sans)'
      }}
    >
      <button 
        onClick={onClose}
        className="absolute top-[16px] right-[16px] w-[36px] h-[36px] rounded-[8px] flex items-center justify-center z-10 transition-colors"
        style={{ background: 'rgba(255,255,255,0.06)' }}
        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
        onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
      >
        <span className="text-[16px] leading-none" style={{ color: '#ffffff' }}>×</span>
      </button>

      <div className="w-full h-[200px] shrink-0">
        <img 
          src={university.image_url || `https://picsum.photos/seed/${university.slug}/420/200`} 
          alt={university.name}
          className="w-full h-full object-cover"
        />
      </div>

      <div className="p-[24px] flex flex-col flex-grow">
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] mb-[4px]" style={{ color: '#ffffff' }}>
          {university.name}
        </h2>
        
        <div className="text-[12px] mb-[20px]" style={{ color: '#6b7280' }}>
          {university.city}, {university.country}
        </div>

        {university.matchScore !== undefined && (
          <div className="self-start px-[14px] py-[6px] rounded-full text-[13px] font-medium mb-[20px]"
            style={{ 
              background: 'rgba(124,58,237,0.2)', 
              border: '1px solid rgba(124,58,237,0.4)', 
              color: '#a78bfa' 
            }}
          >
            {university.matchScore}% Match
          </div>
        )}

        <div className="flex py-[16px] mb-[24px]" style={{ borderTop: '1px solid rgba(255,255,255,0.06)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="flex-1 flex flex-col">
            <span className="text-[10px] uppercase tracking-wider" style={{ color: '#6b7280' }}>ACCEPTANCE</span>
            <span className="text-[16px] font-medium mt-[4px]" style={{ color: '#ffffff' }}>
              {university.acceptance_rate ? `${university.acceptance_rate}%` : 'N/A'}
            </span>
          </div>
          <div className="flex-1 flex flex-col">
            <span className="text-[10px] uppercase tracking-wider" style={{ color: '#6b7280' }}>TUITION</span>
            <span className="text-[16px] font-medium mt-[4px]" style={{ color: '#ffffff' }}>
              {university.annual_tuition_eur === 0 ? 'Free' : university.annual_tuition_eur ? `€${university.annual_tuition_eur}/yr` : 'N/A'}
            </span>
          </div>
          <div className="flex-1 flex flex-col">
            <span className="text-[10px] uppercase tracking-wider" style={{ color: '#6b7280' }}>ECOSYSTEM</span>
            <span className="text-[16px] font-medium mt-[4px] whitespace-nowrap" style={{ color: '#ffffff' }}>
              {ecosystemDisplay}
            </span>
          </div>
        </div>

        <div className="mb-[24px]">
          <div className="text-[10px] uppercase tracking-wider mb-[10px]" style={{ color: '#6b7280' }}>
            DISCIPLINES
          </div>
          <div className="flex flex-wrap gap-[8px]">
            {university.core_disciplines.map(discipline => (
              <div 
                key={discipline}
                className="text-[12px] px-[10px] py-[4px] rounded-full"
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: '#ffffff'
                }}
              >
                {discipline}
              </div>
            ))}
          </div>
        </div>

        <button 
          onClick={() => {
            if (!isSaved)
              addUniversity({
                id: university.id,
                name: university.name,
                matchPercentage: university.matchScore ?? 0,
                image:
                  university.image_url ??
                  `https://picsum.photos/seed/${university.slug}/420/200`,
              })
          }}
          style={{
            background: isSaved ? 'rgba(124,58,237,0.2)' : '#7C3AED',
            border: isSaved ? '1px solid rgba(124,58,237,0.4)' : 'none',
            color: isSaved ? '#a78bfa' : '#ffffff',
            cursor: isSaved ? 'default' : 'pointer'
          }}
          className="mt-auto w-full h-[48px] text-[15px] font-medium rounded-[12px] transition-colors"
          onMouseEnter={(e) => {
            if (!isSaved) e.currentTarget.style.background = '#6d28d9'
          }}
          onMouseLeave={(e) => {
            if (!isSaved) e.currentTarget.style.background = '#7C3AED'
          }}
        >
          {isSaved ? 'Saved to Wishlist ✓' : 'Add to Wishlist'}
        </button>
      </div>
    </motion.div>
  )
}
