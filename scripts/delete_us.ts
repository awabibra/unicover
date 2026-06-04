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

const eliteNeedBlindUs = [
  'harvard-university-us',
  'massachusetts-institute-of-technology-mit-us',
  'stanford-university-us',
  'yale-university-us',
  'princeton-university-us',
  'amherst-college-us',
  'bowdoin-college-us',
  'dartmouth-college-us',
  'brown-university-us'
];

async function cleanupUS() {
  console.log("Cleaning up low-value US entries from Tier 1 map...");
  
  // To avoid Supabase JS client syntax edge cases with complex deletes,
  // we first fetch the IDs of everything that is a US university but NOT elite, then delete by ID.
  const { data: usUnis, error: fetchError } = await supabase
    .from('universities')
    .select('id, slug')
    .like('slug', '%-us');

  if (fetchError) {
    console.error("Fetch failed:", fetchError.message);
    return;
  }

  const toDelete = usUnis
    .filter(u => !eliteNeedBlindUs.includes(u.slug))
    .map(u => u.id);

  console.log(`Found ${usUnis.length} US universities. ${toDelete.length} will be deleted...`);

  if (toDelete.length === 0) {
    console.log("Nothing to delete.");
    return;
  }

  // Delete in batches to avoid URL length limits in REST API
  const BATCH_SIZE = 200;
  for (let i = 0; i < toDelete.length; i += BATCH_SIZE) {
    const batch = toDelete.slice(i, i + BATCH_SIZE);
    const { error: deleteError } = await supabase
      .from('universities')
      .delete()
      .in('id', batch);

    if (deleteError) {
      console.error(`Error deleting batch ${i}:`, deleteError.message);
    } else {
      console.log(`Deleted batch ${i} to ${i + batch.length}`);
    }
  }

  console.log("Cleanup complete!");
}

cleanupUS();
