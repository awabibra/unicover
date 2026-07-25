import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as fs from 'fs';

dotenv.config({ path: fs.existsSync('.env.local') ? '.env.local' : '.env' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("CRITICAL ERROR: Missing SUPABASE credentials.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });

// --- GEOPOLITICAL & SOCIOECONOMIC CONFIGURATION ---

// Countries to completely purge due to conflict, instability, or extremely low standards of living
const EXCLUSION_ZONE = new Set([
  "Sudan", "South Sudan", "Syria", "Yemen", "Afghanistan", "North Korea", 
  "Libya", "Somalia", "Myanmar", "Palestine", "Iraq", "Democratic Republic of the Congo",
  "Central African Republic", "Chad", "Burundi", "Mali", "Niger", "Burkina Faso", 
  "Haiti", "Eritrea", "Venezuela", "Cuba", "Zimbabwe", "Angola", "Mozambique", "Cameroon"
]);

// Top tier global academic destinations with massive student populations and high GDP
const TIER_1 = new Set([
  "USA", "United States", "United Kingdom", "UK", "Germany", "France", "Canada", 
  "Australia", "Japan", "China", "Singapore", "Switzerland", "Netherlands", 
  "Sweden", "Norway", "Denmark", "South Korea"
]);

// Strong emerging markets and regional hubs
const TIER_2 = new Set([
  "Spain", "Italy", "United Arab Emirates", "UAE", "Saudi Arabia", "Malaysia", 
  "Taiwan", "Austria", "Belgium", "Finland", "Qatar", "Ireland", "New Zealand", 
  "Hong Kong", "Israel", "Poland", "Czech Republic", "Portugal", "Greece", "Turkey", "Egypt"
]);

async function optimizeDatabase() {
  console.log("Initializing strict 1,000-university optimization engine...");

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
      console.error("Failed to download database:", error.message);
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

  console.log(`Total universities loaded: ${records.length}`);

  // Sort alphabetically to ensure consistent selection
  records.sort((a, b) => a.name.localeCompare(b.name));

  let toKeep: string[] = [];
  let countryCounts: Record<string, number> = {};

  // First Pass: Retain all Explicit Hidden Gems (High priority, ignore caps and exclusions)
  const gems = records.filter(u => u.global_ranking < 9999);
  for (const gem of gems) {
    toKeep.push(gem.id);
    countryCounts[gem.country] = (countryCounts[gem.country] || 0) + 1;
  }

  // Remove gems from the general pool so we don't process them twice
  const generalPool = records.filter(u => u.global_ranking >= 9999);

  // Second Pass: Distribute based on dynamic caps to approach ~1000
  // Initial caps
  let caps = { tier1: 35, tier2: 15, tier3: 3 };

  // Helper function to simulate a distribution given a set of caps
  function simulateDistribution(t1Cap: number, t2Cap: number, t3Cap: number) {
    let simulatedKeep = [...toKeep];
    let simCounts = { ...countryCounts };

    for (const uni of generalPool) {
      // Hard purge of lowest standard of living/conflict zones
      if (EXCLUSION_ZONE.has(uni.country)) continue;

      let maxAllowed = t3Cap; // Default Tier 3
      if (TIER_1.has(uni.country)) maxAllowed = t1Cap;
      else if (TIER_2.has(uni.country)) maxAllowed = t2Cap;

      const currentCount = simCounts[uni.country] || 0;
      if (currentCount < maxAllowed) {
        simulatedKeep.push(uni.id);
        simCounts[uni.country] = currentCount + 1;
      }
    }
    return simulatedKeep;
  }

  // Iteratively reduce caps until we hit exactly 1000 or as close as possible without dropping below
  let finalSelection = simulateDistribution(caps.tier1, caps.tier2, caps.tier3);
  
  while (finalSelection.length > 1000) {
    if (caps.tier1 > 15 && finalSelection.length > 1000) caps.tier1--;
    if (caps.tier2 > 5 && finalSelection.length > 1000) caps.tier2--;
    if (caps.tier3 > 1 && finalSelection.length > 1000) caps.tier3--;
    
    // If all caps are at minimum and we still exceed 1000, we break and manually slice later
    if (caps.tier1 <= 15 && caps.tier2 <= 5 && caps.tier3 <= 1) break;
    
    finalSelection = simulateDistribution(caps.tier1, caps.tier2, caps.tier3);
  }

  // If we somehow still have more than 1000 (due to many countries), enforce a hard slice
  if (finalSelection.length > 1000) {
    // Keep the gems, slice the rest
    const gemsToKeep = finalSelection.filter(id => gems.some(g => g.id === id));
    const restToKeep = finalSelection.filter(id => !gems.some(g => g.id === id));
    finalSelection = [...gemsToKeep, ...restToKeep.slice(0, 1000 - gemsToKeep.length)];
  }

  // Find what to delete
  const keepSet = new Set(finalSelection);
  const toDelete = records.filter(r => !keepSet.has(r.id)).map(r => r.id);

  console.log(`\n--- OPTIMIZATION RESULTS ---`);
  console.log(`Universities to retain: ${finalSelection.length}`);
  console.log(`Universities to purge: ${toDelete.length}`);
  console.log(`Final Caps -> Tier 1: ${caps.tier1}, Tier 2: ${caps.tier2}, Tier 3: ${caps.tier3}`);

  if (toDelete.length === 0) {
    console.log("No universities require pruning.");
    return;
  }

  console.log(`\nExecuting exact purge of ${toDelete.length} universities...`);

  // Batch delete
  const BATCH_SIZE = 500;
  let batchError = false;

  for (let i = 0; i < toDelete.length; i += BATCH_SIZE) {
    const batch = toDelete.slice(i, i + BATCH_SIZE);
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
    console.log(`\n🎉 PERFECT OPTIMIZATION COMPLETE! Your database is now strictly limited to ${finalSelection.length} extremely high-quality universities.`);
  }
}

optimizeDatabase();
