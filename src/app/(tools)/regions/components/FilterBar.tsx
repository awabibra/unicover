'use client'

import { useState, useEffect } from 'react'

interface Props {
  onFilterChange: (region: string, field: string, tuition: string) => void
}

export default function FilterBar({ onFilterChange }: Props) {
  const [region, setRegion] = useState('All Regions')
  const [field, setField] = useState('All Fields')
  const [tuition, setTuition] = useState('Any')

  useEffect(() => {
    onFilterChange(region, field, tuition)
  }, [region, field, tuition, onFilterChange])

  return (
    <div className="absolute top-[16px] left-[50%] -translate-x-1/2 z-40" style={{ fontFamily: 'var(--font-geist-sans)' }}>
      <div 
        className="flex items-center gap-[8px] px-[16px] py-[8px] rounded-full"
        style={{
          background: 'rgba(10,10,10,0.85)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(255,255,255,0.1)'
        }}
      >
        <div className="flex items-center gap-[8px]">
          <span className="text-[11px]" style={{ color: '#6b7280' }}>Region</span>
          <select 
            value={region} 
            onChange={e => setRegion(e.target.value)}
            className="bg-transparent text-[13px] border-none outline-none cursor-pointer"
            style={{ color: '#ffffff' }}
          >
            <option style={{ background: '#1a1a1a', color: '#ffffff' }} value="All Regions">All Regions</option>
            <option style={{ background: '#1a1a1a', color: '#ffffff' }} value="Europe">Europe</option>
            <option style={{ background: '#1a1a1a', color: '#ffffff' }} value="Asia">Asia</option>
            <option style={{ background: '#1a1a1a', color: '#ffffff' }} value="Africa">Africa</option>
            <option style={{ background: '#1a1a1a', color: '#ffffff' }} value="Pacific">Pacific</option>
          </select>
        </div>

        <div className="w-[1px] h-[16px] mx-[4px]" style={{ background: 'rgba(255,255,255,0.1)' }} />

        <div className="flex items-center gap-[8px]">
          <span className="text-[11px]" style={{ color: '#6b7280' }}>Field</span>
          <select 
            value={field} 
            onChange={e => setField(e.target.value)}
            className="bg-transparent text-[13px] border-none outline-none cursor-pointer"
            style={{ color: '#ffffff' }}
          >
            <option style={{ background: '#1a1a1a', color: '#ffffff' }} value="All Fields">All Fields</option>
            <option style={{ background: '#1a1a1a', color: '#ffffff' }} value="CS & AI">CS & AI</option>
            <option style={{ background: '#1a1a1a', color: '#ffffff' }} value="Engineering">Engineering</option>
            <option style={{ background: '#1a1a1a', color: '#ffffff' }} value="Business">Business</option>
            <option style={{ background: '#1a1a1a', color: '#ffffff' }} value="Natural Sciences">Natural Sciences</option>
          </select>
        </div>

        <div className="w-[1px] h-[16px] mx-[4px]" style={{ background: 'rgba(255,255,255,0.1)' }} />

        <div className="flex items-center gap-[8px]">
          <span className="text-[11px]" style={{ color: '#6b7280' }}>Tuition</span>
          <select 
            value={tuition} 
            onChange={e => setTuition(e.target.value)}
            className="bg-transparent text-[13px] border-none outline-none cursor-pointer"
            style={{ color: '#ffffff' }}
          >
            <option style={{ background: '#1a1a1a', color: '#ffffff' }} value="Any">Any</option>
            <option style={{ background: '#1a1a1a', color: '#ffffff' }} value="Under €10k">Under €10k</option>
            <option style={{ background: '#1a1a1a', color: '#ffffff' }} value="Under €25k">Under €25k</option>
            <option style={{ background: '#1a1a1a', color: '#ffffff' }} value="Under €50k">Under €50k</option>
          </select>
        </div>
      </div>
    </div>
  )
}
