'use client'

import dynamic from 'next/dynamic'
import { motion } from 'framer-motion'
import Link from 'next/link'

// The dynamic import is now safely contained within a pure Client Component
const RegionsMap = dynamic(
  () => import('./RegionsMap'),
  { ssr: false }
)

export default function MapWrapper() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="relative w-full"
      style={{ 
        height: 'calc(100vh - 64px)', 
        backgroundColor: '#0a0a0a',
        fontFamily: 'var(--font-geist-sans)'
      }}
    >

      <RegionsMap />
    </motion.div>
  )
}
