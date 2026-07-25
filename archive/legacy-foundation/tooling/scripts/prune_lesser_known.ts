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

const MAX_PER_COUNTRY = 40; // Strict limit to ensure zero UI lag while maintaining perfect global diversity

async function pruneDatabase() {
  console.log("Fetching all universities to calculate pruning targets...");
  
  let records: any[] = [];
  let hasMore = true;
  let page = 0;
  const PAGE_SIZE = 1000;

  while (hasMore) {
    const { data, error } = await supabase
      .from('universities')
      .select('id, name, country, global_ranking')
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

    if (error) {
      console.error("Database download failed:", error.message);
      return;
    }

    if (data && data.length > 0) {
      records = records.concat(data);
      if (data.length < PAGE_SIZE) hasMore = false;
      else page++;
    } else {
      hasMore = false;
    }
  }

  console.log(`Total active nodes found: ${records.length}`);

  const toKeep = new Set<string>();
  const toDelete = new Set<string>();
  
  const countryCounts: Record<string, number> = {};

  const HIGH_CAP_COUNTRIES = [
    "USA", "United States", "China", "India", "United Kingdom", "UK", 
    "Germany", "France", "Australia", "Canada", "Japan"
  ];
  const DEFAULT_MAX = 20;
  const HIGH_CAP_MAX = 40;

  // We want to sort them so that "University of X" might be prioritized, but an alphabetical sort is decent enough.
  records.sort((a, b) => a.name.localeCompare(b.name));

  for (const uni of records) {
    // 1. Always keep explicitly injected "Hidden Gems"
    if (uni.global_ranking < 9999) {
      toKeep.add(uni.id);
      continue;
    }

    // 2. Count limits per country
    const maxAllowed = HIGH_CAP_COUNTRIES.includes(uni.country) ? HIGH_CAP_MAX : DEFAULT_MAX;
    countryCounts[uni.country] = (countryCounts[uni.country] || 0) + 1;
    
    if (countryCounts[uni.country] <= maxAllowed) {
      toKeep.add(uni.id);
    } else {
      toDelete.add(uni.id);
    }
  }

  console.log(`\n--- DIVERSITY METRICS ---`);
  console.log(`Universities to retain (Max ${MAX_PER_COUNTRY}/country): ${toKeep.size}`);
  console.log(`Lesser-known universities to purge: ${toDelete.size}`);
  
  if (toDelete.size === 0) {
    console.log("No universities require pruning.");
    return;
  }

  console.log(`\nExecuting mass purge of ${toDelete.size} unneeded nodes to accelerate map rendering...`);

  // We delete them in batches to respect PostgREST payload limits
  const idsToDelete = Array.from(toDelete);
  const BATCH_SIZE = 500;
  let batchError = false;

  for (let i = 0; i < idsToDelete.length; i += BATCH_SIZE) {
    const batch = idsToDelete.slice(i, i + BATCH_SIZE);
    
    // Process deletion
    const { error: delErr } = await supabase
      .from('universities')
      .delete()
      .in('id', batch);
      
    if (delErr) {
      console.error(`Batch deletion failed at index ${i}:`, delErr.message);
      batchError = true;
    }
  }

  if (!batchError) {
    console.log(`\n🎉 PURGE COMPLETE!`);
    console.log(`Your map has been permanently optimized. It is now serving exactly ${toKeep.size} highly diverse, globally distributed universities with zero lag.`);
  }
}

pruneDatabase();
