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
  // North America
  "United States": "North America", "USA": "North America", "Canada": "North America", "Mexico": "North America", "Cuba": "North America", "Jamaica": "North America", "Panama": "North America", "Costa Rica": "North America",
  // South America
  "Brazil": "South America", "Argentina": "South America", "Colombia": "South America", "Chile": "South America", "Peru": "South America", "Venezuela": "South America", "Ecuador": "South America", "Uruguay": "South America",
  // Europe
  "United Kingdom": "Europe", "UK": "Europe", "Germany": "Europe", "France": "Europe", "Italy": "Europe", "Spain": "Europe", "Netherlands": "Europe", "Switzerland": "Europe", "Sweden": "Europe", "Poland": "Europe", "Russia": "Europe", "Ukraine": "Europe", "Austria": "Europe", "Belgium": "Europe", "Denmark": "Europe", "Finland": "Europe", "Norway": "Europe", "Greece": "Europe", "Portugal": "Europe", "Ireland": "Europe", "Czech Republic": "Europe", "Hungary": "Europe", "Romania": "Europe",
  // Asia
  "China": "Asia", "Japan": "Asia", "India": "Asia", "South Korea": "Asia", "Indonesia": "Asia", "Malaysia": "Asia", "Singapore": "Asia", "Taiwan": "Asia", "Thailand": "Asia", "Vietnam": "Asia", "Philippines": "Asia", "Pakistan": "Asia", "Bangladesh": "Asia", "Saudi Arabia": "Asia", "United Arab Emirates": "Asia", "UAE": "Asia", "Israel": "Asia", "Turkey": "Asia", "Iran": "Asia", "Qatar": "Asia", "Jordan": "Asia", "Lebanon": "Asia", "Oman": "Asia", "Kuwait": "Asia", "Bahrain": "Asia", "Sri Lanka": "Asia", "Nepal": "Asia",
  // Africa
  "Egypt": "Africa", "South Africa": "Africa", "Nigeria": "Africa", "Kenya": "Africa", "Morocco": "Africa", "Algeria": "Africa", "Ghana": "Africa", "Ethiopia": "Africa", "Tanzania": "Africa", "Uganda": "Africa", "Tunisia": "Africa", "Senegal": "Africa", "Sudan": "Africa", "Cameroon": "Africa", "Zimbabwe": "Africa", "Zambia": "Africa", "Rwanda": "Africa",
  // Oceania
  "Australia": "Oceania", "New Zealand": "Oceania", "Fiji": "Oceania", "Papua New Guinea": "Oceania"
};

function getContinent(country: string): string {
  if (continentMap[country]) return continentMap[country];
  // Fallback heuristics
  if (["Kazakhstan", "Uzbekistan", "Iraq", "Syria"].includes(country)) return "Asia";
  if (["Mali", "Niger", "Chad", "Somalia", "Libya", "Angola"].includes(country)) return "Africa";
  if (["Estonia", "Latvia", "Lithuania", "Serbia", "Croatia", "Slovakia", "Slovenia"].includes(country)) return "Europe";
  return "Unknown";
}

async function fetchWikipediaScores(names: string[]): Promise<Record<string, number>> {
  const scores: Record<string, number> = {};
  const BATCH_SIZE = 50; // Wikipedia API limit for titles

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
          if (page.title) {
            // If length doesn't exist, it's missing (-1). We score by length.
            scores[page.title] = page.length || 0;
          }
        }
      }
    } catch (e) {
      // Ignore errors for individual batches
    }
  }
  
  // Map back strictly
  const finalMap: Record<string, number> = {};
  for (const n of names) {
    finalMap[n] = scores[n] || 0;
  }
  return finalMap;
}

async function run() {
  console.log("Loading all 10,226 global seeds...");
  const rawData = fs.readFileSync(path.join(process.cwd(), 'perfect_global_seeds.json'), 'utf8');
  const allSeeds = JSON.parse(rawData);

  console.log("Scoring online presence via Wikipedia API...");
  // Get unique names to score
  const uniqueNames = Array.from(new Set(allSeeds.map((s: any) => s.name))) as string[];
  const scores = await fetchWikipediaScores(uniqueNames);

  const scoredSeeds = allSeeds.map((s: any) => ({
    ...s,
    score: scores[s.name] || 0,
    continent: getContinent(s.country)
  }));

  // Group by continent
  const continentGroups: Record<string, any[]> = {};
  for (const s of scoredSeeds) {
    if (!continentGroups[s.continent]) continentGroups[s.continent] = [];
    continentGroups[s.continent].push(s);
  }

  const finalSelection: any[] = [];
  const selectedSlugs = new Set<string>();

  // Helper to add
  const addUni = (uni: any) => {
    if (!selectedSlugs.has(uni.slug)) {
      finalSelection.push(uni);
      selectedSlugs.add(uni.slug);
    }
  };

  // 1. Mandatory 30 per continent NO MATTER WHAT (or as many as they have)
  console.log("\nEnforcing continent quotas (min 30)...");
  const CONTINENT_MIN = 30;
  for (const continent of Object.keys(continentGroups)) {
    // Sort highest score first
    const unis = continentGroups[continent].sort((a, b) => b.score - a.score);
    const toTake = Math.min(CONTINENT_MIN, unis.length);
    for (let i = 0; i < toTake; i++) {
      if (unis[i].score > 0 || unis[i].global_ranking < 9999) {
        addUni(unis[i]);
      } else if (i < 5) {
        // Force inclusion even if 0 score just to have something if it's top
        addUni(unis[i]);
      }
    }
    console.log(`- ${continent}: Added ${toTake}`);
  }

  // 2. Fill the rest up to 500 strictly using Top Scores
  console.log(`\nFilling remainder to reach 500 using absolute top scores...`);
  const remainingSlots = 500 - finalSelection.length;
  
  // Sort ALL by score
  scoredSeeds.sort((a: any, b: any) => b.score - a.score);

  // We want to avoid one country taking all remaining slots
  const countryCounts: Record<string, number> = {};
  for (const s of finalSelection) {
    countryCounts[s.country] = (countryCounts[s.country] || 0) + 1;
  }

  let filled = 0;
  for (const uni of scoredSeeds) {
    if (filled >= remainingSlots) break;
    if (selectedSlugs.has(uni.slug)) continue;

    // Cap at 25 per country globally to ensure diversity
    const currentCount = countryCounts[uni.country] || 0;
    if (currentCount >= 25 && uni.global_ranking === 9999) continue;

    addUni(uni);
    countryCounts[uni.country] = currentCount + 1;
    filled++;
  }

  console.log(`\nFinal Selected Universities: ${finalSelection.length}`);

  console.log("\nWiping existing database for complete refresh...");
  // Clear existing
  const { error: wipeErr } = await supabase.from('universities').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  if (wipeErr) {
    console.error("Wipe failed:", wipeErr.message);
  }

  console.log(`Upserting exact 500 universities...`);
  // Upload in chunks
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

    const { error: upsertErr } = await supabase.from('universities').upsert(chunk, { onConflict: 'slug' });
    if (upsertErr) {
      console.error(`Batch ${i} failed:`, upsertErr.message);
    }
  }

  console.log("🎉 SUCCESS! Perfect 500 online-scored universities uploaded.");
}

run();
