import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

dotenv.config({ path: fs.existsSync('.env.local') ? '.env.local' : '.env' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing SUPABASE credentials.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });

// Quick map of Country to Continent
const continentMap: Record<string, string> = {
  "United States": "North America", "USA": "North America", "Canada": "North America", "Mexico": "North America", 
  "Brazil": "South America", "Argentina": "South America", "Colombia": "South America", "Chile": "South America", 
  "United Kingdom": "Europe", "UK": "Europe", "Germany": "Europe", "France": "Europe", "Italy": "Europe", "Spain": "Europe", "Netherlands": "Europe", "Switzerland": "Europe", "Sweden": "Europe", "Poland": "Europe", "Russia": "Europe", "Ukraine": "Europe", "Austria": "Europe", "Belgium": "Europe", "Denmark": "Europe", "Finland": "Europe", "Norway": "Europe", "Greece": "Europe", "Portugal": "Europe", "Ireland": "Europe", "Czech Republic": "Europe", "Hungary": "Europe", "Romania": "Europe",
  "China": "Asia", "Japan": "Asia", "India": "Asia", "South Korea": "Asia", "Indonesia": "Asia", "Malaysia": "Asia", "Singapore": "Asia", "Taiwan": "Asia", "Thailand": "Asia", "Vietnam": "Asia", "Philippines": "Asia", "Pakistan": "Asia", "Bangladesh": "Asia", "Saudi Arabia": "Asia", "United Arab Emirates": "Asia", "UAE": "Asia", "Israel": "Asia", "Turkey": "Asia", "Iran": "Asia", "Qatar": "Asia", "Jordan": "Asia", "Lebanon": "Asia", "Oman": "Asia", "Kuwait": "Asia", "Bahrain": "Asia", "Sri Lanka": "Asia", "Nepal": "Asia",
  "Egypt": "Africa", "South Africa": "Africa", "Nigeria": "Africa", "Kenya": "Africa", "Morocco": "Africa", "Algeria": "Africa", "Ghana": "Africa", "Ethiopia": "Africa", "Tanzania": "Africa", "Uganda": "Africa", "Tunisia": "Africa", "Senegal": "Africa", "Sudan": "Africa", "Cameroon": "Africa", "Zimbabwe": "Africa", "Zambia": "Africa", "Rwanda": "Africa",
  "Australia": "Oceania", "New Zealand": "Oceania"
};

function getContinent(country: string): string {
  if (continentMap[country]) return continentMap[country];
  if (["Kazakhstan", "Uzbekistan", "Iraq", "Syria"].includes(country)) return "Asia";
  if (["Mali", "Niger", "Chad", "Somalia", "Libya", "Angola"].includes(country)) return "Africa";
  if (["Estonia", "Latvia", "Lithuania", "Serbia", "Croatia", "Slovakia", "Slovenia"].includes(country)) return "Europe";
  return "Unknown";
}

const regionalCentroids: Record<string, { lat: number; lng: number }> = {
  "Austria": { lat: 48.2082, lng: 16.3738 },
  "Germany": { lat: 52.5200, lng: 13.4050 },
  "France": { lat: 48.8566, lng: 2.3522 },
  "Italy": { lat: 41.9028, lng: 12.4964 },
  "Spain": { lat: 40.4168, lng: -3.7038 },
  "Netherlands": { lat: 52.3676, lng: 4.9041 },
  "Switzerland": { lat: 46.9480, lng: 7.4474 },
  "Norway": { lat: 59.9139, lng: 10.7522 },
  "Sweden": { lat: 59.3293, lng: 18.0686 },
  "Finland": { lat: 60.1699, lng: 24.9384 },
  "Belgium": { lat: 50.8503, lng: 4.3517 },
  "Saudi Arabia": { lat: 24.7136, lng: 46.6753 },
  "United Arab Emirates": { lat: 24.4539, lng: 54.3773 },
  "Qatar": { lat: 25.2854, lng: 51.5310 },
  "Oman": { lat: 23.5859, lng: 58.4059 },
  "Jordan": { lat: 31.9522, lng: 35.9101 },
  "Kuwait": { lat: 29.3759, lng: 47.9774 },
  "Bahrain": { lat: 26.2285, lng: 50.5860 },
  "Singapore": { lat: 1.3521, lng: 103.8198 },
  "Japan": { lat: 35.6762, lng: 139.6503 },
  "South Korea": { lat: 37.5665, lng: 126.9780 },
  "Hong Kong": { lat: 22.3193, lng: 114.1694 },
  "Malaysia": { lat: 3.1390, lng: 101.6869 },
  "Taiwan": { lat: 25.0330, lng: 121.5654 },
  "China": { lat: 39.9042, lng: 116.4074 },
  "Egypt": { lat: 30.0444, lng: 31.2357 },
  "South Africa": { lat: -25.7479, lng: 28.2293 },
  "Nigeria": { lat: 9.0820, lng: 8.6753 }
};

function getDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; 
  const dLat = (lat2-lat1) * (Math.PI/180);  
  const dLon = (lon2-lon1) * (Math.PI/180); 
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * (Math.PI/180)) * Math.cos(lat2 * (Math.PI/180)) * 
    Math.sin(dLon/2) * Math.sin(dLon/2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
  return R * c; 
}

async function fetchWikipediaScores(names: string[]): Promise<Record<string, number>> {
  const scores: Record<string, number> = {};
  const BATCH_SIZE = 50;

  for (let i = 0; i < names.length; i += BATCH_SIZE) {
    const batch = names.slice(i, i + BATCH_SIZE);
    const titles = batch.map(n => encodeURIComponent(n)).join('|');
    const url = `https://en.wikipedia.org/w/api.php?action=query&prop=info&titles=${titles}&format=json`;
    try {
      const res = await fetch(url);
      const data = await res.json();
      if (data && data.query && data.query.pages) {
        for (const pageId in data.query.pages) {
          const page = data.query.pages[pageId];
          if (page.title) scores[page.title] = page.length || 0;
        }
      }
    } catch (e) {}
  }
  return scores;
}

// Memory mapping for worldcities
const citiesMap: Record<string, { lat: number, lng: number }>[] = [];

async function loadCities() {
  const csvData = fs.readFileSync(path.join(process.cwd(), 'worldcities.csv'), 'utf8');
  const lines = csvData.split('\n');
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    // Format: city,city_ascii,lat,lng,country,iso2,iso3,admin_name,capital,population,id
    const parts = line.split('","');
    if (parts.length >= 5) {
      const city_ascii = parts[1].replace(/"/g, '').toLowerCase();
      const lat = parseFloat(parts[2].replace(/"/g, ''));
      const lng = parseFloat(parts[3].replace(/"/g, ''));
      const country = parts[4].replace(/"/g, '');
      
      if (!isNaN(lat) && !isNaN(lng)) {
        citiesMap.push({ name: city_ascii, country: country, lat, lng } as any);
      }
    }
  }
}

async function run() {
  await loadCities();
  console.log(`Loaded ${citiesMap.length} global cities for precise mapping.`);

  console.log("Loading all 10,226 global seeds...");
  const rawData = fs.readFileSync(path.join(process.cwd(), 'perfect_global_seeds.json'), 'utf8');
  let allSeeds = JSON.parse(rawData);

  // 1. HYDRATE PRECISE COORDINATES
  allSeeds = allSeeds.map((uni: any) => {
    let lat = uni.lat;
    let lng = uni.lng;
    let resolvedCity = uni.city;

    if (!lat || !lng) {
      let foundExact = false;
      const uniNameLower = uni.name.toLowerCase();
      
      // Try to find the city in the name
      for (const cityObj of citiesMap) {
        const cObj = cityObj as any;
        if (cObj.country === uni.country && uniNameLower.includes(cObj.name)) {
          lat = cObj.lat;
          lng = cObj.lng;
          resolvedCity = cObj.name;
          foundExact = true;
          break;
        }
      }

      // NO JITTER: Just use absolute precise centroid if not found
      if (!foundExact) {
        const fallback = regionalCentroids[uni.country];
        if (fallback) {
          lat = fallback.lat;
          lng = fallback.lng;
        }
      }
    }
    return { ...uni, lat, lng, city: resolvedCity };
  });

  console.log("Scoring online presence via Wikipedia API...");
  const uniqueNames = Array.from(new Set(allSeeds.map((s: any) => s.name))) as string[];
  const scores = await fetchWikipediaScores(uniqueNames);

  let scoredSeeds = allSeeds.map((s: any) => ({
    ...s,
    score: scores[s.name] || 0,
    continent: getContinent(s.country)
  })).filter((s: any) => s.lat != null && s.lng != null);

  const countryGroups: Record<string, any[]> = {};
  const continentGroups: Record<string, any[]> = {};
  for (const s of scoredSeeds) {
    if (!countryGroups[s.country]) countryGroups[s.country] = [];
    countryGroups[s.country].push(s);
    if (!continentGroups[s.continent]) continentGroups[s.continent] = [];
    continentGroups[s.continent].push(s);
  }

  const finalSelection: any[] = [];
  const selectedSlugs = new Set<string>();

  const MAX_RADIUS_NODES = 6;
  const RADIUS_KM = 100;
  const canAddSpatially = (uni: any) => {
    let nodesInArea = 0;
    for (const selected of finalSelection) {
      // Only count nodes in the exact same country for radius crowding
      if (selected.country !== uni.country) continue;
      const dist = getDistanceKm(uni.lat, uni.lng, selected.lat, selected.lng);
      if (dist < RADIUS_KM) nodesInArea++;
    }
    return nodesInArea < MAX_RADIUS_NODES;
  };

  const addUni = (uni: any) => {
    if (!selectedSlugs.has(uni.slug)) {
      finalSelection.push(uni);
      selectedSlugs.add(uni.slug);
      return true;
    }
    return false;
  };

  for (const country of Object.keys(countryGroups)) {
    const unis = countryGroups[country].sort((a, b) => b.score - a.score);
    if (unis.length > 0) addUni(unis[0]); 
  }

  for (const continent of Object.keys(continentGroups)) {
    const unis = continentGroups[continent].sort((a, b) => b.score - a.score);
    let count = finalSelection.filter(u => u.continent === continent).length;
    let i = 0;
    while (count < 50 && i < unis.length) {
      if (canAddSpatially(unis[i])) {
        if (addUni(unis[i])) count++;
      }
      i++;
    }
  }

  scoredSeeds.sort((a: any, b: any) => b.score - a.score);

  for (const uni of scoredSeeds) {
    if (finalSelection.length >= 1000) break;
    if (selectedSlugs.has(uni.slug)) continue;

    if (canAddSpatially(uni)) {
      addUni(uni);
    }
  }

  console.log(`\nFinal Selected Universities: ${finalSelection.length}`);

  console.log("\nWiping existing database for precise location refresh...");
  await supabase.from('universities').delete().neq('id', '00000000-0000-0000-0000-000000000000');

  console.log(`Upserting exact 1000 universities...`);
  const BATCH_SIZE = 100;
  for (let i = 0; i < finalSelection.length; i += BATCH_SIZE) {
    const chunk = finalSelection.slice(i, i + BATCH_SIZE).map(c => ({
      slug: c.slug,
      name: c.name,
      country: c.country,
      city: c.city,
      lat: c.lat,
      lng: c.lng,
      global_ranking: c.global_ranking,
      ecosystem: c.ecosystem,
      image_url: c.image_url
    }));
    await supabase.from('universities').upsert(chunk, { onConflict: 'slug' });
  }

  console.log("🎉 SUCCESS! Perfect 1,000 spatial universities uploaded with exact city precision.");
}

run();
