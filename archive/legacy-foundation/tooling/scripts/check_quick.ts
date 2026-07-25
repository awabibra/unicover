import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false }
});

async function run() {
  const { data, error } = await supabase
    .from('university_profiles')
    .select(`
      overview_description, 
      student_sentiment_score, 
      pros, 
      cons,
      university_id
    `)
    .limit(5);

  if (error) {
    if (error.code === '42P01') {
      console.log("❌ The tables have not been created yet. Please run the SQL migration in Supabase first.");
    } else {
      console.error("Error fetching profiles:", error.message);
    }
    return;
  }

  if (data && data.length > 0) {
    console.log(`Found ${data.length} profiles:\n`);
    data.forEach(d => {
      console.log(`=== University ID: ${d.university_id} ===`);
      console.log(`Sentiment Score: ${d.student_sentiment_score}/100`);
      console.log(`Overview: ${d.overview_description?.substring(0, 100)}...`);
      console.log(`Pros: ${d.pros ? d.pros.slice(0, 2).join(", ") : 'none'}`);
      console.log(`Cons: ${d.cons ? d.cons.slice(0, 2).join(", ") : 'none'}`);
      console.log("\n");
    });
  } else {
    console.log("No profiles generated yet. You need to run 'npx tsx scripts/sync_intelligence.ts' first.");
  }
}

run();
