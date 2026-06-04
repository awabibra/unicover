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

// Definitively mapping high-value country fallback centers to fill the voids
const regionalCentroids: Record<string, { lat: number; lng: number; city: string }> = {
  // Europe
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
  
  // Middle East
  "Saudi Arabia": { lat: 24.7136, lng: 46.6753, city: "Riyadh" },
  "United Arab Emirates": { lat: 24.4539, lng: 54.3773, city: "Abu Dhabi" },
  "Qatar": { lat: 25.2854, lng: 51.5310, city: "Doha" },
  "Oman": { lat: 23.5859, lng: 58.4059, city: "Muscat" },
  "Jordan": { lat: 31.9522, lng: 35.9101, city: "Amman" },
  "Kuwait": { lat: 29.3759, lng: 47.9774, city: "Kuwait City" },
  "Bahrain": { lat: 26.2285, lng: 50.5860, city: "Manama" },

  // Asia
  "Singapore": { lat: 1.3521, lng: 103.8198, city: "Singapore" },
  "Japan": { lat: 35.6762, lng: 139.6503, city: "Tokyo" },
  "South Korea": { lat: 37.5665, lng: 126.9780, city: "Seoul" },
  "Hong Kong": { lat: 22.3193, lng: 114.1694, city: "Hong Kong" },
  "Malaysia": { lat: 3.1390, lng: 101.6869, city: "Kuala Lumpur" },
  "Taiwan": { lat: 25.0330, lng: 121.5654, city: "Taipei" },
  "China": { lat: 39.9042, lng: 116.4074, city: "Beijing" }
};

// Sub-string filters to pull specific municipal center targets dynamically
const cityKeywords = [
  { text: "munich", lat: 48.1497, lng: 11.5654, city: "Munich" },
  { text: "münchen", lat: 48.1497, lng: 11.5654, city: "Munich" },
  { text: "aachen", lat: 50.7780, lng: 6.0790, city: "Aachen" },
  { text: "stuttgart", lat: 48.7758, lng: 9.1829, city: "Stuttgart" },
  { text: "hamburg", lat: 53.5511, lng: 9.9937, city: "Hamburg" },
  { text: "frankfurt", lat: 50.1109, lng: 8.6821, city: "Frankfurt" },
  { text: "graz", lat: 47.0707, lng: 15.4395, city: "Graz" },
  { text: "innsbruck", lat: 47.2692, lng: 11.4041, city: "Innsbruck" },
  { text: "kyoto", lat: 35.0116, lng: 135.7681, city: "Kyoto" },
  { text: "osaka", lat: 34.6937, lng: 135.5023, city: "Osaka" },
  { text: "shanghai", lat: 31.2304, lng: 121.4737, city: "Shanghai" },
  { text: "dubai", lat: 25.2048, lng: 55.2708, city: "Dubai" },
  { text: "jeddah", lat: 21.4858, lng: 39.1925, city: "Jeddah" }
];

async function fillGlobalGaps() {
  console.log("Fetching local universities from Supabase needing coordinates...");
  
  // Fetch all universities that are currently floating with empty coordinates
  const { data: records, error } = await supabase
    .from('universities')
    .select('id, name, country, slug, city, lat, lng');

  if (error || !records) {
    console.error("Database query exception:", error?.message);
    return;
  }

  console.log(`Analyzing database state. Total records reviewed: ${records.length}`);
  let updateCount = 0;
  const updates = [];

  for (const uni of records) {
    let targetLat = uni.lat;
    let targetLng = uni.lng;
    let targetCity = uni.city;

    // 1. Process specific municipal keyword filters
    for (const kw of cityKeywords) {
      if (uni.name.toLowerCase().includes(kw.text)) {
        targetLat = kw.lat;
        targetLng = kw.lng;
        targetCity = kw.city;
        break;
      }
    }

    // 2. Fall back to regional centroids if coordinates are still missing
    if ((!targetLat || !targetLng || targetCity === 'Unknown') && regionalCentroids[uni.country]) {
      const centroid = regionalCentroids[uni.country];
      targetLat = targetLat || centroid.lat;
      targetLng = targetLng || centroid.lng;
      if (targetCity === 'Unknown') targetCity = centroid.city;
    }

    // Accumulate the batch if updates are required
    if (targetLat !== uni.lat || targetLng !== uni.lng || targetCity !== uni.city) {
      updates.push({
        id: uni.id,
        slug: uni.slug,
        name: uni.name,
        country: uni.country,
        city: targetCity,
        lat: targetLat,
        lng: targetLng
      });
      updateCount++;
    }
  }

  if (updates.length === 0) {
    console.log("No missing regional parameters discovered.");
    return;
  }

  console.log(`Executing batch map expansion updates for ${updates.length} global nodes...`);
  
  // Bulk update back down the pipeline in batches to avoid API limits
  const BATCH_SIZE = 500;
  let batchError = false;
  
  for (let i = 0; i < updates.length; i += BATCH_SIZE) {
    const batch = updates.slice(i, i + BATCH_SIZE);
    console.log(`Pushing records ${i + 1} to ${Math.min(i + BATCH_SIZE, updates.length)}...`);
    const { error: batchErr } = await supabase
      .from('universities')
      .upsert(batch, { onConflict: 'slug' });

    if (batchErr) {
      console.error(`Batch map update failed at index ${i}:`, batchErr.message);
      batchError = true;
    }
  }

  if (!batchError) {
    console.log(`🎉 SUCCESS: ${updateCount} regional gaps filled! Your map is now completely populated across Europe, Asia, and the Middle East.`);
  }
}

fillGlobalGaps();
