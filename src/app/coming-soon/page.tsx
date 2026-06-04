'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import GlobalHeader from '@/components/GlobalHeader'
import Link from 'next/link'
import { ArrowLeft, Sparkles, Heart } from 'lucide-react'

// Heart particle component
const FloatingHeart = ({ id, x, y, onComplete }: { id: number, x: number, y: number, onComplete: (id: number) => void }) => {
  const randomX = (Math.random() - 0.5) * 150;
  const randomY = -150 - Math.random() * 100;
  const randomRotation = (Math.random() - 0.5) * 60;
  const randomScale = 0.5 + Math.random() * 0.8;

  return (
    <motion.div
      initial={{ x, y, scale: 0, opacity: 1, rotate: 0 }}
      animate={{ 
        x: x + randomX, 
        y: y + randomY, 
        scale: randomScale, 
        opacity: 0, 
        rotate: randomRotation 
      }}
      transition={{ duration: 1.2, ease: "easeOut" }}
      onAnimationComplete={() => onComplete(id)}
      className="absolute pointer-events-none z-50 text-rose-500 drop-shadow-[0_0_15px_rgba(244,63,94,0.6)]"
      style={{ left: 0, top: 0 }}
    >
      <Heart fill="currentColor" size={24} />
    </motion.div>
  )
}

export default function ComingSoonPage() {
  const [particles, setParticles] = useState<{ id: number, x: number, y: number }[]>([])
  let nextId = 0

  const handlePopHearts = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    // Center of the button relative to the viewport
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    
    // Spawn 8-12 hearts
    const newParticles = Array.from({ length: 10 }).map((_, i) => ({
      id: Date.now() + i,
      x,
      y
    }))
    
    setParticles(prev => [...prev, ...newParticles])
  }

  const removeParticle = (id: number) => {
    setParticles(prev => prev.filter(p => p.id !== id))
  }

  return (
    <div className="min-h-screen text-white relative overflow-hidden bg-zinc-950 flex flex-col" style={{ fontFamily: 'var(--font-geist-sans)' }}>
      <GlobalHeader />

      {/* Abstract Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-violet-900/20 via-zinc-950 to-zinc-950" />
        
        <motion.div 
          animate={{ rotate: 360, scale: [1, 1.1, 1] }}
          transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
          className="absolute -top-1/4 -right-1/4 w-[70vw] h-[70vw] bg-fuchsia-600/10 rounded-full blur-[150px] mix-blend-screen"
        />
        <motion.div 
          animate={{ rotate: -360, scale: [1, 1.2, 1] }}
          transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
          className="absolute -bottom-1/4 -left-1/4 w-[80vw] h-[80vw] bg-violet-600/10 rounded-full blur-[150px] mix-blend-screen"
        />

        {/* Grid pattern */}
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-100 contrast-150 mix-blend-overlay" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,#000_20%,transparent_100%)]" />
      </div>

      <main className="flex-1 flex flex-col items-center justify-center relative z-10 px-6 mt-16 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
          className="max-w-3xl flex flex-col items-center"
        >
          <h1 className="text-5xl md:text-7xl font-black tracking-tighter mb-6 text-transparent bg-clip-text bg-gradient-to-br from-white via-zinc-200 to-zinc-500 drop-shadow-2xl">
            Feature not available yet. <br />
            <span className="bg-gradient-to-r from-violet-400 to-fuchsia-400 text-transparent bg-clip-text">Coming soon!</span>
          </h1>

          <p className="text-zinc-400 text-lg md:text-xl font-medium tracking-wide mb-12 max-w-xl leading-relaxed">
            We are crafting something extraordinary behind the scenes. This feature is currently in the lab, getting polished for release.
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handlePopHearts}
              className="relative group px-10 py-5 rounded-full bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white font-black tracking-widest uppercase shadow-[0_0_40px_rgba(244,63,94,0.4)] transition-all overflow-hidden"
            >
              <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
              <span className="relative z-10 flex items-center gap-3">
                <Heart fill="currentColor" size={18} /> Show Some Love
              </span>
            </motion.button>
            
            <Link href="/dashboard" className="group px-8 py-5 rounded-full bg-white/5 border border-white/10 text-white font-bold tracking-widest uppercase hover:bg-white/10 transition-colors backdrop-blur-xl flex items-center gap-3">
              <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" /> Back to Dashboard
            </Link>
          </div>
        </motion.div>
      </main>

      {/* Render Heart Particles */}
      {particles.map(p => (
        <FloatingHeart key={p.id} id={p.id} x={p.x} y={p.y} onComplete={removeParticle} />
      ))}
    </div>
  )
}
