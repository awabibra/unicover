'use client'

import dynamic from 'next/dynamic'
import { motion } from 'framer-motion'

// Mapbox needs the browser, so skip server-side rendering here.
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
