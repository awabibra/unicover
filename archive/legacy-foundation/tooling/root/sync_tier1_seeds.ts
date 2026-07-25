import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

// Attempt to load .env.local first, fallback to .env
dotenv.config({ path: fs.existsSync('.env.local') ? '.env.local' : '.env' });

// Initialize Supabase Connection
// Look for standard or NEXT_PUBLIC prefixed variables for flexibility
const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("CRITICAL ERROR: Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment variables.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false }
});

const SEED_FILE_PATH = path.join(process.cwd(), 'perfect_global_seeds.json');
const BATCH_SIZE = 500; // Optimal payload size for Supabase Postgres performance

async function syncSeedsToSupabase() {
  console.log(`Reading seed profiles from: ${SEED_FILE_PATH}`);
  
  if (!fs.existsSync(SEED_FILE_PATH)) {
    console.error(`CRITICAL: Source file '${SEED_FILE_PATH}' not found. Make sure to run your Python matcher first.`);
    return;
  }

  const rawData = fs.readFileSync(SEED_FILE_PATH, 'utf-8');
  const universities = JSON.parse(rawData);
  console.log(`Discovered ${universities.length} total university entities to synchronize.`);

  // Mapping array to match your exact PostgreSQL table definitions
  const dbPayload = universities.map((uni: any) => ({
    slug: uni.slug,
    name: uni.name,
    country: uni.country,
    city: uni.city || 'Unknown',
    lat: uni.lat,
    lng: uni.lng,
    global_ranking: uni.global_ranking || 9999,
    ecosystem: uni.ecosystem,
    image_url: uni.image_url
  }));

  console.log(`\nBeginning batch transactional updates to Supabase...`);
  
  for (let i = 0; i < dbPayload.length; i += BATCH_SIZE) {
    const currentBatch = dbPayload.slice(i, i + BATCH_SIZE);
    console.log(`Pushing records ${i + 1} to ${Math.min(i + BATCH_SIZE, dbPayload.length)}...`);

    // High performance bulk upsert
    const { error } = await supabase
      .from('universities')
      .upsert(currentBatch, { onConflict: 'slug' });

    if (error) {
      console.error(`❌ BATCH INSERTION EXCEPTION between index ${i} and ${i + BATCH_SIZE}:`, error.message);
      // Continuous iteration on fallback mode
    }
  }

  console.log(`\n🎉 SUCCESS! Synchronization complete. Check your Supabase Data Dashboard.`);
}

syncSeedsToSupabase().catch((err) => {
  console.error("Fatal exception encountered during synchronization loop:", err);
});
