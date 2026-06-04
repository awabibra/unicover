'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { motion, AnimatePresence } from 'framer-motion'
import { createClient } from '@supabase/supabase-js'
import { UniversityPin, FullUniversityPin } from '@/types/university'
import UniversityMarker from './UniversityMarker'
import ClusterMarker from './ClusterMarker'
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

export default function RegionsMap() {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  
  
  
  const [universities, setUniversities] = useState<FullUniversityPin[]>([])
  const universitiesRef = useRef<FullUniversityPin[]>([])
  
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  const [mapLoaded, setMapLoaded] = useState(false)
  const [mapBounds, setMapBounds] = useState<mapboxgl.LngLatBoundsLike | null>(null)
  const [universitiesInView, setUniversitiesInView] = useState<{ centerPos: { x: number; y: number }, unis: FullUniversityPin[] }[]>([])
  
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
        let allData: any[] = [];
        let hasMore = true;
        let page = 0;
        const PAGE_SIZE = 1000;

        while (hasMore) {
          const { data, error: dbError } = await supabaseAnon
            .from('universities')
            .select('id, slug, name, city, country, lat, lng, ecosystem, image_url, global_ranking, university_profiles(*), programs(tuition_domestic, tuition_international, core_disciplines, admission_requirements)')
            .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
            
          if (dbError) {
            setError(dbError.message);
            hasMore = false;
          } else if (data && data.length > 0) {
            allData = allData.concat(data);
            if (data.length < PAGE_SIZE) hasMore = false;
            else page++;
          } else {
            hasMore = false;
          }
        }

        if (allData.length > 0) {
          let minLng = 180, maxLng = -180, minLat = 90, maxLat = -90;
          const normalized = allData.map(uni => {
            if (uni.lng != null && uni.lat != null) {
              if (uni.lng < minLng) minLng = uni.lng;
              if (uni.lng > maxLng) maxLng = uni.lng;
              if (uni.lat < minLat) minLat = uni.lat;
              if (uni.lat > maxLat) maxLat = uni.lat;
            }
            const allDisciplines = uni.programs?.flatMap((p: any) => p.core_disciplines) || [];
            const minTuition = uni.programs?.length ? Math.min(...uni.programs.map((p: any) => p.tuition_international || p.tuition_domestic || 0).filter((t: number) => t > 0)) : 0;
            return {
              ...uni,
              overview_description: uni.university_profiles?.overview_description,
              atmosphere: uni.university_profiles?.atmosphere,
              requirements_summary: uni.university_profiles?.requirements_summary,
              known_for: uni.university_profiles?.known_for || [],
              pros: uni.university_profiles?.pros || [],
              cons: uni.university_profiles?.cons || [],
              student_sentiment_score: uni.university_profiles?.student_sentiment_score,
              cost_of_living_summary: uni.university_profiles?.cost_of_living_summary,
              student_quotes: uni.university_profiles?.student_quotes || [],
              core_disciplines: Array.from(new Set(allDisciplines)),
              annual_tuition_eur: minTuition === Infinity ? null : minTuition,
              programs: uni.programs,
              acceptance_rate: null,
              rigor: 'unknown'
            }
          });
          setUniversities(normalized as FullUniversityPin[])

          if (minLng !== 180) {
            // Apply a nice padding (approx 12 degrees) for the game-like restricted map boundary
            setMapBounds([
              [minLng - 15, minLat - 15], // Southwest
              [maxLng + 15, maxLat + 15]  // Northeast
            ]);
          }
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoadingData(false)
      }
    }
    
    fetchUniversities()
  }, [])

  function updateMarkers() {
    if (!mapRef.current) return
    const map = mapRef.current
    
    const viewable = universitiesRef.current
      .filter(uni => uni.lat != null && uni.lng != null)
      .map(uni => ({
        uni,
        pos: map.project([uni.lng, uni.lat])
      }))

    // VISUAL CLUSTERING LOGIC: Group markers within 20 screen pixels of each other
    const CLUSTER_RADIUS_PX = 20;
    const clusters: { centerPos: { x: number; y: number }, unis: FullUniversityPin[] }[] = [];

    for (const item of viewable) {
      let addedToCluster = false;
      for (const cluster of clusters) {
        // ENFORCE SAME COUNTRY CLUSTERING
        if (cluster.unis[0].country !== item.uni.country) continue;

        const dx = cluster.centerPos.x - item.pos.x;
        const dy = cluster.centerPos.y - item.pos.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < CLUSTER_RADIUS_PX) {
          cluster.unis.push(item.uni);
          addedToCluster = true;
          break;
        }
      }
      if (!addedToCluster) {
        clusters.push({ centerPos: item.pos, unis: [item.uni] });
      }
    }

    setUniversitiesInView(clusters)
  }

  useEffect(() => {
    if (!mapContainerRef.current) return
    if (mapRef.current) return
    
    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {
          'streets': {
            type: 'vector',
            url: 'mapbox://mapbox.mapbox-streets-v8'
          }
        },
        layers: [
          {
            id: 'background',
            type: 'background',
            paint: { 'background-color': '#1a1a2e' } // Act as landmass
          },
          {
            id: 'water',
            type: 'fill',
            source: 'streets',
            'source-layer': 'water',
            paint: {
              'fill-color': '#0d0d0d' // Act as deep space/ocean background
            }
          },
          {
            id: 'borders',
            type: 'line',
            source: 'streets',
            'source-layer': 'admin',
            filter: ['==', 'admin_level', 0], // Country level
            paint: {
              'line-color': '#2a2a3e',
              'line-width': 1
            }
          }
        ]
      },
      center: [0, 20],
      zoom: 1.5,
      minZoom: 1.5,
      maxZoom: 14,
      dragRotate: false,
      pitchWithRotate: false,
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

  useEffect(() => {
    if (mapLoaded && mapRef.current && mapBounds) {
      const map = mapRef.current;
      
      // 1. Set the hard boundaries so the user cannot pan out into endless empty space
      map.setMaxBounds(mapBounds);
      
      // 2. Smoothly fly into the perfect viewing box with a premium cinematic feel
      const [[w, s], [e, n]] = mapBounds as [[number, number], [number, number]];
      
      map.fitBounds([
        [w + 8, s + 8],
        [e - 8, n - 8]
      ], { 
        padding: { top: 80, bottom: 80, left: 80, right: 80 },
        animate: false, // Jump instantly without any weird zooming or panning
        maxZoom: 5
      });
    }
  }, [mapLoaded, mapBounds]);
  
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
          {universitiesInView.map((cluster, idx) => {
            const visibleUnis = cluster.unis.filter(u => isVisible(u))
            if (visibleUnis.length === 0) return null

            if (visibleUnis.length === 1) {
              const uni = visibleUnis[0]
              return (
                <UniversityMarker
                  key={uni.id}
                  university={uni}
                  pixelPosition={cluster.centerPos}
                  onSelect={(u) => setSelectedUni(u)}
                  isSelected={selectedUni?.id === uni.id}
                  visible={true}
                />
              )
            } else {
              return (
                <ClusterMarker
                  key={`cluster-${idx}`}
                  universities={visibleUnis}
                  pixelPosition={cluster.centerPos}
                  onSelect={(u) => setSelectedUni(u)}
                  visible={true}
                />
              )
            }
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
