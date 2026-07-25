'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { FullUniversityPin } from '@/types/university'
import HoverTooltip from './HoverTooltip'

interface Props {
  university: FullUniversityPin
  pixelPosition: { x: number; y: number }
  onSelect: (university: FullUniversityPin) => void
  isSelected: boolean
  visible: boolean
}

export default function UniversityMarker({ university, pixelPosition, onSelect, isSelected, visible }: Props) {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <motion.div
      style={{
        position: 'absolute',
        left: pixelPosition.x,
        top: pixelPosition.y,
        pointerEvents: visible ? 'auto' : 'none',
        zIndex: isSelected || isHovered ? 10 : 1,
        fontFamily: 'var(--font-geist-sans)'
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: visible ? 1 : 0 }}
      transition={{ duration: 0.3 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onSelect(university)}
      className="flex items-center justify-center cursor-pointer -translate-x-1/2 -translate-y-1/2"
    >
      <AnimatePresence>
        {isHovered && !isSelected && (
          <HoverTooltip university={university} />
        )}
      </AnimatePresence>

      <motion.div
        className="w-[10px] h-[10px] rounded-full"
        style={{
          background: '#7C3AED',
          border: '1px solid rgba(255,255,255,0.2)',
          boxShadow: isHovered || isSelected ? '0 0 16px rgba(124,58,237,0.7)' : '0 0 8px rgba(124,58,237,0.4)',
        }}
        animate={{
          scale: isHovered || isSelected ? 1.4 : 1
        }}
        transition={{ duration: 0.15, ease: 'easeOut' }}
      />
    </motion.div>
  )
}
