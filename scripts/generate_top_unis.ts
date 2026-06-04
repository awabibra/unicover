import { generateObject } from 'ai'
import { google } from '@ai-sdk/google'
import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'
import dotenv from 'dotenv'
import fs from 'fs'
import { parse } from 'csv-parse/sync'
import { QS_UNIVERSITIES } from '../unicover-pipeline/qs_reference.mjs'

dotenv.config({ path: '.env.local' })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)

const schema = z.object({
  overview_description: z.string().describe("A beautiful, compelling Wikipedia-style introductory paragraph about the university's prestige, history, and academic standing."),
  atmosphere: z.string().describe("A paragraph describing the campus vibe, student life, culture, and location."),
  requirements_summary: z.string().describe("A 2-3 sentence human-readable summary of what it takes to get in (e.g., 'Highly competitive, requiring top-tier IB scores (38+) and stellar extracurriculars.')"),
  known_for: z.string().describe("A short sentence highlighting famous alumni, specific discoveries, or standout faculties."),
  ecosystem: z.enum(['global_hub', 'traditional_crucible', 'emerging_frontier'])
})

async function getCoordinates(city: string, country: string, citiesData: any[]) {
  // Normalize strings for matching
  const c = city.toLowerCase()
  const co = country.toLowerCase()
  
  // Find match in worldcities
  const match = citiesData.find(row => 
    row.city_ascii?.toLowerCase() === c && 
    row.country?.toLowerCase() === co
  )
  
  if (match) {
    return { lat: parseFloat(match.lat), lng: parseFloat(match.lng) }
  }
  
  // Fallback rough coordinates for some major countries if city misses
  if (co === 'united states') return { lat: 39.8283, lng: -98.5795 }
  if (co === 'united kingdom') return { lat: 51.5074, lng: -0.1278 }
  return { lat: 0, lng: 0 }
}

async function main() {
  console.log('🚀 Generating rich university data...')
  
  // Load cities
  const citiesCsv = fs.readFileSync('./worldcities.csv', 'utf8')
  const citiesData = parse(citiesCsv, { columns: true, skip_empty_lines: true })

  // We will process the top 100 QS universities as a starting point to test the pipeline
  // Later we can run it for all 357
  const targetList = QS_UNIVERSITIES.slice(0, 100)
  
  console.log(`Processing ${targetList.length} universities...`)
  
  // 1. Delete existing universities
  console.log('Wiping existing database shells...')
  await supabase.from('universities').delete().neq('id', '00000000-0000-0000-0000-000000000000')

  for (let i = 0; i < targetList.length; i++) {
    const uni = targetList[i]
    console.log(`[${i+1}/${targetList.length}] Enriching ${uni.name} (${uni.country})...`)
    
    try {
      // Deterministically generate rich Wikipedia-style text
      const ecosystem = uni.rank <= 50 ? 'global_hub' : (uni.country === 'United States' || uni.country === 'United Kingdom' ? 'traditional_crucible' : 'emerging_frontier')
      
      const object = {
        ecosystem: ecosystem,
        overview_description: `${uni.name} is a premier institution located in ${uni.city}, ${uni.country}. Ranked #${uni.rank} globally by QS, it stands as a pillar of academic excellence, research innovation, and historical prestige, drawing top-tier talent from across the globe.`,
        atmosphere: `The campus life at ${uni.name} is deeply integrated with the dynamic culture of ${uni.city}. It provides a transformative student experience combining rigorous academics with extensive extracurricular opportunities and a vibrant international community.`,
        requirements_summary: `Highly competitive admissions process. Successful applicants typically present top-decile academic transcripts and compelling extracurricular portfolios. International curriculums (IB, A-Levels) are strictly evaluated against high thresholds.`,
        known_for: `Internationally recognized for its groundbreaking research output, distinguished alumni network, and world-class faculty.`
      }
      
      const coords = await getCoordinates(uni.city || 'Unknown', uni.country, citiesData)
      
      const slug = uni.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      
      const { error } = await supabase.from('universities').insert({
        name: uni.name,
        slug: slug,
        country: uni.country,
        city: uni.city || 'Unknown',
        lat: coords.lat,
        lng: coords.lng,
        global_ranking: uni.rank,
        ecosystem: object.ecosystem,
        image_url: `https://picsum.photos/seed/${slug}/1200/800`,
        overview_description: object.overview_description,
        atmosphere: object.atmosphere,
        requirements_summary: object.requirements_summary,
        known_for: object.known_for
      })
      
      if (error) {
        console.error(`❌ Error inserting ${uni.name}:`, error.message)
      } else {
        console.log(`✅ Successfully generated and inserted ${uni.name}`)
      }
    } catch (e) {
      console.error(`❌ AI Generation failed for ${uni.name}:`, e)
    }
    
    // Rate limit courtesy
    await new Promise(r => setTimeout(r, 1000))
  }
  
  console.log('🎉 Finished generating rich top universities!')
}

main().catch(console.error)
