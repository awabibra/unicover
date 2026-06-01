'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { motion, AnimatePresence } from 'framer-motion'
import { createClient } from '@supabase/supabase-js'
import { UniversityPin } from '@/types/university'
import UniversityMarker from './UniversityMarker'
import FilterBar from './FilterBar'
import DetailPanel from './DetailPanel'

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || ''
if (!process.env.NEXT_PUBLIC_MAPBOX_TOKEN) {
  console.error('NEXT_PUBLIC_MAPBOX_TOKEN is not set — map will not render')
}

const supabaseAnon = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
)

type FullUniversityPin = UniversityPin & {
  acceptance_rate: number | null
  annual_tuition_eur: number | null
  ecosystem: string
  rigor: string
  core_disciplines: string[]
  image_url: string | null
}

export default function RegionsMap() {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  
  
  
  const [universities, setUniversities] = useState<FullUniversityPin[]>([])
  const universitiesRef = useRef<FullUniversityPin[]>([])
  
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  const [mapLoaded, setMapLoaded] = useState(false)
  const [universitiesInView, setUniversitiesInView] = useState<{ uni: FullUniversityPin; pos: { x: number; y: number } }[]>([])
  
  const [selectedUni, setSelectedUni] = useState<FullUniversityPin | null>(null)
  
  const [regionFilter, setRegionFilter] = useState('All Regions')
  const [fieldFilter, setFieldFilter] = useState('All Fields')
  const [tuitionFilter, setTuitionFilter] = useState('Any')

  useEffect(() => {
    universitiesRef.current = universities
    if (mapLoaded) {
      updateMarkers()
    }
  }, [universities, mapLoaded])

  useEffect(() => {
    const fetchUniversities = async () => {
      setLoadingData(true)
      try {
        const { data, error: dbError } = await supabaseAnon
          .from('universities')
          .select('id, slug, name, city, country, lat, lng, acceptance_rate, annual_tuition_eur, ecosystem, rigor, core_disciplines, image_url')
          
        if (dbError) {
          setError(dbError.message)
        } else if (data) {
          setUniversities(data as FullUniversityPin[])
        }
      } finally {
        setLoadingData(false)
      }
    }
    
    fetchUniversities()
  }, [])

  const updateMarkers = useCallback(() => {
    if (!mapRef.current) return
    const map = mapRef.current
    
    setUniversitiesInView(
      universitiesRef.current.map(uni => ({
        uni,
        pos: map.project([uni.lng, uni.lat])
      }))
    )
  }, [])

  useEffect(() => {
    if (!mapContainerRef.current) return
    if (mapRef.current) return
    
    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {
          'natural-earth': {
            type: 'vector',
            url: 'mapbox://mapbox.country-boundaries-v1'
          }
        },
        layers: [
          {
            id: 'background',
            type: 'background',
            paint: { 'background-color': '#0d0d0d' }
          },
          {
            id: 'landmass',
            type: 'fill',
            source: 'natural-earth',
            'source-layer': 'country_boundaries',
            paint: {
              'fill-color': '#1a1a2e',
              'fill-outline-color': '#2a2a3e'
            }
          }
        ]
      },
      center: [0, 20],
      zoom: 1.5,
      projection: { name: 'mercator' }
    })
    
    mapRef.current = map

    map.on('load', () => {
      setMapLoaded(true)
      updateMarkers()
    })
    
    map.on('move', updateMarkers)
    map.on('zoom', updateMarkers)
    
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])
  
  const isVisible = (uni: FullUniversityPin) => {
    if (regionFilter !== 'All Regions') {
      if (regionFilter === 'Europe' && !['Switzerland', 'Germany', 'Austria', 'Belgium', 'Netherlands', 'Italy', 'France'].includes(uni.country)) return false
      if (regionFilter === 'UK' && uni.country !== 'UK') return false
      if (regionFilter === 'Middle East' && !['Saudi Arabia', 'Lebanon', 'UAE', 'Turkey'].includes(uni.country)) return false
      if (regionFilter === 'USA' && uni.country !== 'USA') return false
    }
    
    if (fieldFilter !== 'All Fields') {
      const fieldMap: Record<string, string[]> = {
        'CS & AI': ['Computer Science', 'Informatics'],
        'Engineering': ['Engineering'],
        'Business': ['Business', 'Economics', 'Management', 'Finance', 'Commerce'],
        'Natural Sciences': ['Natural Sciences', 'Physics', 'Sciences', 'Biological Sciences', 'Earth Sciences', 'Science']
      }
      const allowed = fieldMap[fieldFilter] || []
      const hasMatch = uni.core_disciplines.some(d => allowed.some(a => d.includes(a)))
      if (!hasMatch) return false
    }
    
    if (tuitionFilter !== 'Any') {
      const t = uni.annual_tuition_eur || 0
      if (tuitionFilter === 'Under €10k' && t >= 10000) return false
      if (tuitionFilter === 'Under €25k' && t >= 25000) return false
      if (tuitionFilter === 'Under €50k' && t >= 50000) return false
    }
    
    return true
  }

  const handleFilterChange = useCallback((region: string, field: string, tuition: string) => {
    setRegionFilter(region)
    setFieldFilter(field)
    setTuitionFilter(tuition)
  }, [])

  return (
    <div className="relative w-full h-full overflow-hidden" style={{ fontFamily: 'var(--font-geist-sans)' }}>
      {error && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 text-[#ffffff] px-[24px] py-[16px] rounded-[16px]" style={{ background: 'rgba(10,10,10,0.95)', border: '1px solid rgba(255,255,255,0.1)' }}>
          Error loading universities: {error}
        </div>
      )}
      
      {loadingData && !error && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50">
          <div className="w-[48px] h-[48px] rounded-full border-2 border-t-transparent border-[#7C3AED] animate-spin" />
        </div>
      )}

      <FilterBar onFilterChange={handleFilterChange} />

      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: mapLoaded ? 1 : 0 }}
        transition={{ duration: 0.5 }}
        style={{ position: 'relative', height: '100%', width: '100%' }}
      >
        <div ref={mapContainerRef} style={{ height: 'calc(100vh - 64px)', width: '100%' }} />
        
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          {universitiesInView.map(({ uni, pos }) => {
            const visible = isVisible(uni)
            return (
              <UniversityMarker
                key={uni.id}
                university={uni}
                pixelPosition={pos}
                onSelect={(u) => setSelectedUni(u)}
                isSelected={selectedUni?.id === uni.id}
                visible={visible}
              />
            )
          })}
        </div>
      </motion.div>

      <AnimatePresence>
        {selectedUni && (
          <DetailPanel university={selectedUni} onClose={() => setSelectedUni(null)} />
        )}
      </AnimatePresence>
    </div>
  )
}
