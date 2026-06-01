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
      <Link href="/" className="absolute top-[16px] left-[24px] z-[100] font-bold tracking-tight text-xl text-white flex items-center gap-2 cursor-pointer transition-opacity hover:opacity-80">
        <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.8)]" />
        UniOS
      </Link>
      <RegionsMap />
    </motion.div>
  )
}
