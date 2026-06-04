'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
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
  universities: FullUniversityPin[]
  pixelPosition: { x: number; y: number }
  onSelect: (university: FullUniversityPin) => void
  visible: boolean
}

export default function ClusterMarker({ universities, pixelPosition, onSelect, visible }: Props) {
  const [isHovered, setIsHovered] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  if (!visible) return null

  return (
    <motion.div
      style={{
        position: 'absolute',
        left: pixelPosition.x,
        top: pixelPosition.y,
        pointerEvents: visible ? 'auto' : 'none',
        zIndex: isOpen ? 50 : isHovered ? 40 : 20,
        fontFamily: 'var(--font-geist-sans)'
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: visible ? 1 : 0 }}
      transition={{ duration: 0.3 }}
      className="flex items-center justify-center -translate-x-1/2 -translate-y-1/2"
    >
      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={menuRef}
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="absolute bottom-full mb-4 w-64 rounded-xl overflow-hidden shadow-2xl flex flex-col"
            style={{
              background: 'rgba(20, 20, 25, 0.75)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <div className="px-4 py-3 border-b border-white/5 bg-white/5">
              <span className="text-xs font-semibold text-white/60 uppercase tracking-wider">
                {universities.length} Universities Here
              </span>
            </div>
            <div className="flex flex-col max-h-[250px] overflow-y-auto custom-scrollbar">
              {universities.map((uni) => (
                <button
                  key={uni.id}
                  onClick={(e) => {
                    e.stopPropagation()
                    setIsOpen(false)
                    onSelect(uni)
                  }}
                  className="px-4 py-3 text-left transition-colors duration-200 hover:bg-white/10 active:bg-white/5"
                >
                  <div className="text-sm font-medium text-white truncate">{uni.name}</div>
                  <div className="text-xs text-white/50 mt-1 truncate">
                    {uni.city !== 'Unknown' ? `${uni.city}, ` : ''}{uni.country}
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={() => setIsOpen(!isOpen)}
        className="w-[24px] h-[24px] rounded-full flex items-center justify-center text-[11px] font-bold text-white transition-shadow"
        style={{
          background: 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)',
          border: '1px solid rgba(255,255,255,0.3)',
          boxShadow: isHovered || isOpen ? '0 0 24px rgba(139,92,246,0.8)' : '0 0 12px rgba(139,92,246,0.5)',
        }}
        animate={{
          scale: isHovered || isOpen ? 1.15 : 1
        }}
        transition={{ duration: 0.15, ease: 'easeOut' }}
      >
        {universities.length}
      </motion.button>
    </motion.div>
  )
}
