import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function listCompleted() {
  const { data: universities, error } = await supabase
    .from('universities')
    .select('id, name');

  if (error) {
    console.error("Error fetching universities:", error.message);
    return;
  }

  const { data: profiles } = await supabase.from('university_profiles').select('university_id');
  const existingProfileIds = new Set(profiles?.map(p => p.university_id) || []);

  const completed = universities.filter(u => existingProfileIds.has(u.id));

  console.log(`Total Successfully Completed: ${completed.length}`);
  completed.forEach(u => console.log(`- ${u.name}`));
}

listCompleted();
