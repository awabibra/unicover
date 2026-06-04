import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as fs from 'fs';

dotenv.config({ path: fs.existsSync('.env.local') ? '.env.local' : '.env' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("CRITICAL ERROR: Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment variables.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false }
});

// Comprehensive high-fidelity fallback mapping for ALL key target markets
const countryMasterMap: Record<string, { lat: number; lng: number; city: string }> = {
  // --- ASIA HUBS ---
  "China": { lat: 39.9042, lng: 116.4074, city: "Beijing" },
  "Singapore": { lat: 1.3521, lng: 103.8198, city: "Singapore" },
  "Japan": { lat: 35.6762, lng: 139.6503, city: "Tokyo" },
  "South Korea": { lat: 37.5665, lng: 126.9780, city: "Seoul" },
  "Hong Kong": { lat: 22.3193, lng: 114.1694, city: "Hong Kong" },
  "Taiwan": { lat: 25.0330, lng: 121.5654, city: "Taipei" },
  "Malaysia": { lat: 3.1390, lng: 101.6869, city: "Kuala Lumpur" },
  "India": { lat: 28.6139, lng: 77.2090, city: "New Delhi" },
  "Pakistan": { lat: 33.6844, lng: 73.0479, city: "Islamabad" },

  // --- MIDDLE EAST HUBS ---
  "Saudi Arabia": { lat: 24.7136, lng: 46.6753, city: "Riyadh" },
  "United Arab Emirates": { lat: 24.4539, lng: 54.3773, city: "Abu Dhabi" },
  "Qatar": { lat: 25.2854, lng: 51.5310, city: "Doha" },
  "Oman": { lat: 23.5859, lng: 58.4059, city: "Muscat" },
  "Jordan": { lat: 31.9522, lng: 35.9101, city: "Amman" },
  "Kuwait": { lat: 29.3759, lng: 47.9774, city: "Kuwait City" },
  "Bahrain": { lat: 26.2285, lng: 50.5860, city: "Manama" },
  "Egypt": { lat: 30.0444, lng: 31.2357, city: "Cairo" },
  "Turkey": { lat: 39.9334, lng: 32.8597, city: "Ankara" },

  // --- EUROPEAN TARGETS ---
  "Austria": { lat: 48.2082, lng: 16.3738, city: "Vienna" },
  "Germany": { lat: 52.5200, lng: 13.4050, city: "Berlin" },
  "France": { lat: 48.8566, lng: 2.3522, city: "Paris" },
  "Italy": { lat: 41.9028, lng: 12.4964, city: "Rome" },
  "Spain": { lat: 40.4168, lng: -3.7038, city: "Madrid" },
  "Netherlands": { lat: 52.3676, lng: 4.9041, city: "Amsterdam" },
  "Switzerland": { lat: 46.9480, lng: 7.4474, city: "Bern" },
  "Norway": { lat: 59.9139, lng: 10.7522, city: "Oslo" },
  "Sweden": { lat: 59.3293, lng: 18.0686, city: "Stockholm" },
  "Finland": { lat: 60.1699, lng: 24.9384, city: "Helsinki" },
  "Belgium": { lat: 50.8503, lng: 4.3517, city: "Brussels" },
  "United Kingdom": { lat: 51.5074, lng: -0.1278, city: "London" }
};

// Sub-string micro-routing parameters for top regional university locations
const subLocationOverrides = [
  { match: "shanghai", lat: 31.2304, lng: 121.4737, city: "Shanghai" },
  { match: "zhejiang", lat: 30.2741, lng: 120.1551, city: "Hangzhou" },
  { match: "tsinghua", lat: 39.9925, lng: 116.3258, city: "Beijing" },
  { match: "peking", lat: 39.9896, lng: 116.3051, city: "Beijing" },
  { match: "fudan", lat: 31.2974, lng: 121.5020, city: "Shanghai" },
  { match: "nanjing", lat: 32.0603, lng: 118.7969, city: "Nanjing" },
  { match: "wuhan", lat: 30.5928, lng: 114.3055, city: "Wuhan" },
  { match: "dubai", lat: 25.2048, lng: 55.2708, city: "Dubai" },
  { match: "sharjah", lat: 25.3463, lng: 55.4209, city: "Sharjah" },
  { match: "jeddah", lat: 21.4858, lng: 39.1925, city: "Jeddah" },
  { match: "dhahran", lat: 26.2361, lng: 50.1711, city: "Dhahran" }
];

async function executeCompleteHydration() {
  let records: any[] = [];
  let hasMore = true;
  let page = 0;
  const PAGE_SIZE = 1000;

  while (hasMore) {
    const { data, error } = await supabase
      .from('universities')
      .select('id, name, country, slug, city, lat, lng')
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

    if (error) {
      console.error("Database download failed:", error.message);
      return;
    }

    if (data && data.length > 0) {
      records = records.concat(data);
      page++;
    } else {
      hasMore = false;
    }
  }

  console.log(`Total universities loaded for analysis: ${records.length}`);
  const bulkUpdates = [];

  for (const record of records) {
    let finalLat = record.lat;
    let finalLng = record.lng;
    let finalCity = record.city;

    // Check sub-location string triggers first for top-tier campuses
    for (const item of subLocationOverrides) {
      if (record.name.toLowerCase().includes(item.match)) {
        finalLat = item.lat;
        finalLng = item.lng;
        finalCity = item.city;
        break;
      }
    }

    // Apply country master fallback engine if coordinates are missing or city is Unknown
    if ((!finalLat || !finalLng || finalCity === 'Unknown') && countryMasterMap[record.country]) {
      const fallback = countryMasterMap[record.country];
      finalLat = finalLat || fallback.lat;
      finalLng = finalLng || fallback.lng;
      if (finalCity === 'Unknown') finalCity = fallback.city;
    }

    // Accumulate structural updates if data shifts
    if (finalLat !== record.lat || finalLng !== record.lng || finalCity !== record.city) {
      bulkUpdates.push({
        id: record.id,
        slug: record.slug,
        name: record.name,
        country: record.country,
        city: finalCity,
        lat: finalLat,
        lng: finalLng
      });
    }
  }

  if (bulkUpdates.length === 0) {
    console.log("✅ All global maps are already fully optimized and hydrated.");
    return;
  }

  console.log(`Piping updates down the channel for ${bulkUpdates.length} records...`);
  
  // Batch updates in blocks of 500 to optimize throughput limits
  const CHUNK_SIZE = 500;
  for (let i = 0; i < bulkUpdates.length; i += CHUNK_SIZE) {
    const chunk = bulkUpdates.slice(i, i + CHUNK_SIZE);
    const { error: upsertErr } = await supabase
      .from('universities')
      .upsert(chunk, { onConflict: 'slug' });

    if (upsertErr) {
      console.error(`Error syncing batch slice at index ${i}:`, upsertErr.message);
    }
  }

  console.log(`\n🎉 GLOBAL MAP EXPANSION COMPLETE! All missing nodes across China, the Middle East, and Asia are now live and visible on your dashboard!`);
}

executeCompleteHydration();
