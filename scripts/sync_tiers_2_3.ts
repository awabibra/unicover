import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import path from 'path';
import crypto from 'crypto';

// Load environment variables from .env.local
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env.local');
  process.exit(1);
}

// Create Supabase client (preferably using Service Role Key to bypass RLS for data ingestion)
const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false }
});

const GenerationSchema = z.object({
  programs: z.array(z.object({
    title: z.string().describe("Specific name of the program, e.g., 'BSc in Computer Science'"),
    degree_level: z.enum(["Bachelor's", "Master's", "PhD"]),
    duration_months: z.number().int(),
    tuition_per_year: z.number().int().describe("Tuition in EUR per year. If it's free, put 0. NOTE: TUM charges 2000-6000 EUR for non-EU students as of 2024."),
    instruction_language: z.string().describe("e.g. 'English', 'German', 'Bilingual'"),
    core_disciplines: z.array(z.string()).describe("e.g. ['Computer Science', 'Engineering']"),
    accepted_curriculums: z.array(z.string()).describe("e.g. ['IB', 'A-Levels', 'US', 'National']"),
    min_gpa_us: z.number().nullable().optional(),
    min_ib_score: z.number().int().nullable().optional(),
    min_alevel_points: z.number().int().nullable().optional(),
    requires_sat: z.boolean().default(false),
    requires_gmat_gre: z.boolean().default(false),
    min_undergrad_gpa: z.number().nullable().optional(),
    requires_research_proposal: z.boolean().default(false),
    max_age_limit: z.number().int().nullable().optional(),
    target_intakes: z.array(z.string()).describe("e.g. ['September', 'Spring']")
  })).min(1).max(3),
  scholarships: z.array(z.object({
    program_index: z.number().int().describe("Index of the program in the programs array this applies to, or -1 if university-wide"),
    name: z.string(),
    funding_type: z.enum(['Fully Funded', 'Zero Tuition', 'Partial']),
    monthly_stipend_eur: z.number().int(),
    eligible_citizenships: z.array(z.string()).describe("Array of countries, or ['ALL']"),
    extracurricular_requirements: z.array(z.string())
  }))
});

async function run() {
  console.log("🚀 Starting AI Data Ingestion Pipeline (Direct DB Insertion)...");

  // 1. Fetch all universities
  const { data: universities, error: uniError } = await supabase
    .from('universities')
    .select('id, name, country, city, global_ranking')
    .order('global_ranking', { ascending: true, nullsFirst: false });

  if (uniError || !universities) {
    console.error("❌ Failed to fetch universities:", uniError);
    return;
  }
  
  console.log(`✅ Found ${universities.length} universities in the database.`);

  // 2. Fetch which universities already have programs (to allow resumability)
  const { data: existingPrograms, error: progError } = await supabase
    .from('programs')
    .select('university_id');

  if (progError) {
    console.error("❌ Failed to fetch existing programs:", progError);
    return;
  }

  const existingUniIds = new Set(existingPrograms.map(p => p.university_id));
  const pendingUniversities = universities.filter(u => !existingUniIds.has(u.id));

  console.log(`✅ ${existingUniIds.size} universities already have programs.`);
  console.log(`⏳ ${pendingUniversities.length} universities pending ingestion.`);

  if (pendingUniversities.length === 0) {
    console.log("🎉 All universities have been processed!");
    return;
  }

  // To prevent getting rate limited, process sequentially in batches.
  // We'll process up to 10 in one script run for safety.
  const BATCH_SIZE = 10;
  const batch = pendingUniversities.slice(0, BATCH_SIZE);
  console.log(`\nProcessing a batch of ${batch.length} universities...`);

  for (const uni of batch) {
    console.log(`\n🤖 Generating data for ${uni.name} (${uni.country})...`);
    
    try {
      const { object } = await generateObject({
        model: google('gemini-3.5-flash'),
        schema: GenerationSchema,
        prompt: `
          You are an elite university data compiler. Generate highly accurate, up-to-date (2026) academic program and scholarship metadata for ${uni.name} located in ${uni.city}, ${uni.country}.
          Global Ranking roughly: ${uni.global_ranking}.

          CRITICAL INSTRUCTIONS:
          - Provide 1 to 3 actual major programs (e.g., BSc Computer Science, Master's in Engineering, etc.)
          - Ensure tuition costs are incredibly accurate for international students (in EUR). 
          - TU Munich (TUM) introduced tuition fees of €2,000 - €6,000 per semester for non-EU students starting Winter 2024/2025. Reflect this.
          - KAUST, MBZUAI are fully funded with high stipends (€2,000+).
          - US Need-Blind schools (like Harvard, MIT, Princeton) have high tuition (€60,000+) but MUST include a 'Fully Funded' Need-Blind Scholarship for 'ALL' citizenships.
          - European schools (Germany, Norway) mostly have low semester fees (e.g. €1,500/year or less). Translate this to 'Zero Tuition' or 'Partial' depending on exact numbers.
          - ONLY use 'Fully Funded', 'Zero Tuition', or 'Partial' for scholarship funding_type.
        `
      });

      // 3. Prepare inserts
      const programInserts = object.programs.map(p => ({
        id: crypto.randomUUID(),
        university_id: uni.id,
        title: p.title,
        degree_level: p.degree_level,
        duration_months: p.duration_months,
        tuition_per_year: p.tuition_per_year,
        instruction_language: p.instruction_language,
        core_disciplines: p.core_disciplines,
        accepted_curriculums: p.accepted_curriculums || [],
        min_gpa_us: p.min_gpa_us ?? null,
        min_ib_score: p.min_ib_score ?? null,
        min_alevel_points: p.min_alevel_points ?? null,
        requires_sat: p.requires_sat ?? false,
        requires_gmat_gre: p.requires_gmat_gre ?? false,
        min_undergrad_gpa: p.min_undergrad_gpa ?? null,
        requires_research_proposal: p.requires_research_proposal ?? false,
        max_age_limit: p.max_age_limit ?? null,
        target_intakes: p.target_intakes || []
      }));

      const scholarshipInserts = object.scholarships.map(s => ({
        id: crypto.randomUUID(),
        university_id: uni.id,
        program_id: (s.program_index >= 0 && s.program_index < programInserts.length) ? programInserts[s.program_index].id : null,
        name: s.name,
        funding_type: s.funding_type,
        monthly_stipend_eur: s.monthly_stipend_eur,
        eligible_citizenships: s.eligible_citizenships || [],
        extracurricular_requirements: s.extracurricular_requirements || []
      }));

      // 4. Execute inserts
      const { error: insertProgError } = await supabase.from('programs').insert(programInserts);
      if (insertProgError) {
        console.error(`❌ DB Error inserting programs for ${uni.name}:`, insertProgError.message);
        continue;
      }

      if (scholarshipInserts.length > 0) {
        const { error: insertScholError } = await supabase.from('scholarships').insert(scholarshipInserts);
        if (insertScholError) {
          console.error(`❌ DB Error inserting scholarships for ${uni.name}:`, insertScholError.message);
          // If scholarship fails, program is still inserted, which is mostly fine but missing scholarships. 
        }
      }

      console.log(`✅ Inserted ${programInserts.length} programs and ${scholarshipInserts.length} scholarships for ${uni.name}`);

      // Small delay to respect rate limits (15 RPM on Free Tier = 1 request per 4 seconds)
      await new Promise(resolve => setTimeout(resolve, 4500));

    } catch (err: any) {
      console.error(`❌ AI Generation Failed for ${uni.name}:`, err.message || err);
    }
  }

  console.log(`\n🎉 Batch complete. Run the script again to process the next batch.`);
}

run();
