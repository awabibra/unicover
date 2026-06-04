import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
import fs from 'fs'
import path from 'path'
import { QS_UNIVERSITIES } from '../unicover-pipeline/qs_reference.mjs'

dotenv.config({ path: '.env.local' })
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabase = createClient(supabaseUrl, supabaseKey)

// 1. Continents Map
const continents: Record<string, string[]> = {
  'Africa': ['South Africa', 'Ghana', 'Egypt', 'Morocco', 'Nigeria', 'Kenya', 'Ethiopia', 'Uganda', 'Tanzania', 'Algeria', 'Tunisia'],
  'South America': ['Brazil', 'Argentina', 'Chile', 'Colombia', 'Peru', 'Ecuador', 'Uruguay', 'Venezuela', 'Bolivia', 'Paraguay'],
  'Asia': ['China', 'India', 'Japan', 'South Korea', 'Singapore', 'Malaysia', 'Thailand', 'Indonesia', 'Philippines', 'Vietnam', 'Pakistan', 'Saudi Arabia', 'United Arab Emirates', 'Qatar', 'Lebanon', 'Jordan', 'Turkey', 'Israel', 'Kazakhstan', 'Azerbaijan', 'Taiwan', 'Hong Kong', 'Sri Lanka', 'Bangladesh', 'Kuwait', 'Oman', 'Bahrain'],
  'Europe': ['United Kingdom', 'Germany', 'France', 'Netherlands', 'Switzerland', 'Sweden', 'Denmark', 'Finland', 'Norway', 'Italy', 'Spain', 'Belgium', 'Austria', 'Ireland', 'Portugal', 'Poland', 'Czech Republic', 'Hungary', 'Russia', 'Greece', 'Romania', 'Slovenia', 'Lithuania', 'Estonia'],
  'North America': ['United States', 'Canada', 'Mexico', 'Costa Rica', 'Panama', 'Jamaica'],
  'Oceania': ['Australia', 'New Zealand', 'Fiji', 'Papua New Guinea']
}

function getContinent(country: string): string {
  for (const [continent, countries] of Object.entries(continents)) {
    if (countries.includes(country)) return continent;
  }
  return 'Unknown';
}

async function fetchWiki(uniName: string): Promise<{ lat: number | null, lng: number | null, extract: string | null, thumbnail: string | null }> {
  try {
    const headers = { 'User-Agent': 'UnicoverDataPipeline/1.0 (contact@awabibrah.com)' };
    
    // 1. Search for the best matching page title
    const searchRes = await fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(uniName)}&utf8=&format=json`, { headers });
    if (!searchRes.ok) return { lat: null, lng: null, extract: null, thumbnail: null };
    const searchData = await searchRes.json();
    
    if (!searchData.query || !searchData.query.search || searchData.query.search.length === 0) {
      return { lat: null, lng: null, extract: null, thumbnail: null };
    }
    
    const pageTitle = searchData.query.search[0].title;
    
    // 2. Fetch the summary for that page
    const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pageTitle)}`, { headers });
    if (!res.ok) return { lat: null, lng: null, extract: null, thumbnail: null };
    const data = await res.json();
    return {
      lat: data.coordinates?.lat || null,
      lng: data.coordinates?.lon || null,
      extract: data.extract || null,
      thumbnail: data.thumbnail?.source || null
    };
  } catch (e) {
    return { lat: null, lng: null, extract: null, thumbnail: null };
  }
}

function slugify(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '')
}

async function main() {
  console.log('🚀 Phase 1: Generating Diverse Global Universities using Wikipedia API');
  
  // 2. Load Perfect Global Seeds
  const seedsPath = path.resolve(process.cwd(), 'perfect_global_seeds.json');
  const seeds = JSON.parse(fs.readFileSync(seedsPath, 'utf8'));
  
  let finalUnis = [...QS_UNIVERSITIES];
  const existingNames = new Set(finalUnis.map(u => u.name));
  
  // 3. Fill up to 30 per continent
  const requiredPerContinent = 30;
  const currentCounts: Record<string, number> = {};
  
  // Count existing QS distributions
  for (const uni of finalUnis) {
    const cont = getContinent(uni.country);
    currentCounts[cont] = (currentCounts[cont] || 0) + 1;
  }
  
  console.log('📊 QS Continent Distribution:', currentCounts);
  
  // Find additional universities from seeds
  for (const seed of seeds) {
    if (existingNames.has(seed.name)) continue;
    
    const cont = getContinent(seed.country);
    if (cont === 'Unknown') continue;
    
    if ((currentCounts[cont] || 0) < requiredPerContinent) {
      finalUnis.push({
        name: seed.name,
        country: seed.country,
        rank: 9999
      });
      existingNames.add(seed.name);
      currentCounts[cont] = (currentCounts[cont] || 0) + 1;
    }
  }
  
  console.log('📊 Final Continent Distribution:', currentCounts);
  console.log(`🌍 Total Universities to Process: ${finalUnis.length}`);
  
  // 4. Fetch Wikipedia Data and Insert
  let inserted = 0;
  let skipped = 0;
  
  for (let i = 0; i < finalUnis.length; i++) {
    const uni = finalUnis[i];
    console.log(`[${i+1}/${finalUnis.length}] Fetching ${uni.name}...`);
    
    // Slight delay to respect API rate limits
    await new Promise(r => setTimeout(r, 250));
    
    const wiki = await fetchWiki(uni.name);
    
    if (!wiki.extract) {
      console.log(`⚠️  Skipping ${uni.name} - No Wikipedia page found`);
      skipped++;
      continue;
    }
    
    const ecosystem = uni.rank <= 50 ? 'global_hub' : (uni.country === 'United States' || uni.country === 'United Kingdom' ? 'traditional_crucible' : 'emerging_frontier');
    
    const record = {
      slug: slugify(uni.name),
      name: uni.name,
      country: uni.country,
      city: uni.city || 'Unknown', // Will rely on coords mostly
      lat: wiki.lat,
      lng: wiki.lng,
      global_ranking: uni.rank === 9999 ? null : uni.rank,
      ecosystem: ecosystem,
      image_url: wiki.thumbnail || `https://images.unicover.app/unis/${slugify(uni.name)}.jpg`,
      overview_description: wiki.extract,
      atmosphere: `A vibrant campus community shaped by the academic traditions of ${uni.country}.`,
      requirements_summary: uni.rank <= 100 ? "Highly competitive admissions demanding top decile academic performance." : "Competitive admissions process assessing both academic merit and extracurricular involvement.",
      known_for: uni.rank <= 100 ? "World-class research output and distinguished alumni networks." : "Strong regional impact and growing international presence."
    };
    
    const { error } = await supabase.from('universities').upsert(record, { onConflict: 'slug' });
    
    if (error) {
      console.error(`❌ DB Error on ${uni.name}:`, error.message);
    } else {
      inserted++;
    }
  }
  
  console.log(`\\n🎉 Finished! Inserted: ${inserted}, Skipped: ${skipped}`);
}

main().catch(console.error);
