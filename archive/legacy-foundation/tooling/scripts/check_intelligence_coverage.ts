import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false }
});

async function run() {
  console.log("📊 Running Intelligence Database Coverage Report...\n");

  const { count: totalUniversities } = await supabase
    .from('universities')
    .select('*', { count: 'exact', head: true });

  const { count: profiledUniversities } = await supabase
    .from('university_profiles')
    .select('*', { count: 'exact', head: true });

  if (totalUniversities === null || totalUniversities === 0) {
    console.log("No universities found.");
    return;
  }

  const coveragePercent = ((profiledUniversities || 0) / totalUniversities) * 100;
  
  console.log(`University Coverage: ${profiledUniversities} / ${totalUniversities} (${coveragePercent.toFixed(2)}%)`);

  // Analyze specific fields within profiles
  const { data: profiles } = await supabase
    .from('university_profiles')
    .select('overview_description, pros, cons, student_sentiment_score');

  if (profiles && profiles.length > 0) {
    let hasDescription = 0;
    let hasProsCons = 0;
    let hasSentiment = 0;

    profiles.forEach(p => {
      if (p.overview_description && p.overview_description.length > 0) hasDescription++;
      if (p.pros && p.pros.length > 0 && p.cons && p.cons.length > 0) hasProsCons++;
      if (p.student_sentiment_score !== null) hasSentiment++;
    });

    console.log(`\nSpecific Field Coverage (of ${profiles.length} profiled):`);
    console.log(`- Overview Description: ${((hasDescription / profiles.length) * 100).toFixed(2)}%`);
    console.log(`- Pros & Cons: ${((hasProsCons / profiles.length) * 100).toFixed(2)}%`);
    console.log(`- Sentiment Score: ${((hasSentiment / profiles.length) * 100).toFixed(2)}%`);
  }

  const { count: totalPrograms } = await supabase
    .from('programs')
    .select('*', { count: 'exact', head: true });

  const { count: intelligentPrograms } = await supabase
    .from('program_intelligence')
    .select('*', { count: 'exact', head: true });

  if (totalPrograms !== null && totalPrograms > 0) {
    const progCoveragePercent = ((intelligentPrograms || 0) / totalPrograms) * 100;
    console.log(`\nProgram Intelligence Coverage: ${intelligentPrograms} / ${totalPrograms} (${progCoveragePercent.toFixed(2)}%)`);
  }
}

run();
