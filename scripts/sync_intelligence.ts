import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import path from 'path';
import crypto from 'crypto';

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

const GenerationSchema = z.object({
  profile: z.object({
    overview_description: z.string(),
    history_background: z.string(),
    reputation_summary: z.string(),
    atmosphere: z.string(),
    student_life: z.string(),
    academics_summary: z.string(),
    career_outcomes: z.string(),
    cost_of_living_summary: z.string(),
    housing_affordability: z.string(),
    requirements_summary: z.string(),
    admissions_competitiveness: z.string(),
    known_for: z.array(z.string()).describe("e.g. ['Engineering', 'Business', 'Research']"),
    pros: z.array(z.string()).describe("e.g. ['Strong engineering programs', 'Large international community']"),
    cons: z.array(z.string()).describe("e.g. ['High cost of living', 'Competitive housing market']"),
    student_sentiment_score: z.number().min(0).max(100).describe("Overall student sentiment out of 100"),
    student_quotes: z.array(z.object({
      theme: z.string(),
      summary: z.string()
    })).describe("Simulated summaries of real student opinions based on public forums/reviews")
  }),
  sources: z.array(z.object({
    source_type: z.string().describe("e.g., 'Wikipedia', 'Student Forums', 'QS Ranking', 'Official Website'"),
    url: z.string().url().nullable().optional(),
    title: z.string(),
    confidence_score: z.number().min(0).max(1).describe("Confidence in the accuracy of this source's information (0.0 to 1.0)")
  })),
  programs_intelligence: z.array(z.object({
    program_title: z.string(),
    degree_level: z.enum(["Bachelor's", "Master's", "PhD"]),
    known_for: z.array(z.string()),
    career_prospects: z.string(),
    difficulty: z.string(),
    industry_links: z.string(),
    tuition_domestic: z.number().nullable().describe("Domestic tuition fee. MUST be mathematically converted to EUR."),
    tuition_international: z.number().nullable().describe("International tuition fee. MUST be mathematically converted to EUR."),
    admission_requirements: z.object({
      ib_diploma: z.string().optional().describe("Requirements for IB Diploma"),
      british_a_levels: z.string().optional().describe("Requirements for British A-Levels/IGCSE"),
      us_diploma: z.string().optional().describe("Requirements for US High School Diploma (GPA)"),
      national_curriculum: z.string().optional().describe("Requirements for National Curriculum"),
      european_abitur: z.string().optional().describe("Requirements for European Abitur/Matura"),
      french_baccalaureate: z.string().optional().describe("Requirements for French Baccalauréat")
    }).optional().describe("Only populate keys for curriculums you have confident data for.")
  })).optional()
});

async function run() {
  console.log("🚀 Starting AI Intelligence Ingestion Pipeline...");

  const { data: universities, error: uniError } = await supabase
    .from('universities')
    .select('id, name, country, city, global_ranking')
    .order('global_ranking', { ascending: true, nullsFirst: false });

  if (uniError || !universities) {
    console.error("❌ Failed to fetch universities:", uniError);
    return;
  }
  
  console.log(`✅ Found ${universities.length} universities.`);

  const { data: existingProfiles, error: profError } = await supabase
    .from('university_profiles')
    .select('university_id');

  if (profError) {
    console.error("❌ Failed to fetch existing profiles:", profError);
    return;
  }

  const existingUniIds = new Set(existingProfiles.map(p => p.university_id));
  const pendingUniversities = universities.filter(u => !existingUniIds.has(u.id));

  console.log(`✅ ${existingUniIds.size} universities already have profiles.`);
  console.log(`⏳ ${pendingUniversities.length} universities pending ingestion.`);

  if (pendingUniversities.length === 0) {
    console.log("🎉 All universities have been processed!");
    return;
  }

  const batch = pendingUniversities; // Process all remaining universities
  console.log(`\nProcessing all ${batch.length} remaining universities. This may take a while...`);

  for (const uni of batch) {
    console.log(`\n🤖 Generating intelligence data for ${uni.name} (${uni.country})...`);
    
    try {
      const { data: programsData } = await supabase
        .from('programs')
        .select('id, title, degree_level')
        .eq('university_id', uni.id);

      const programsListContext = programsData?.map(p => `${p.title} (${p.degree_level})`).join(', ') || 'No specific programs loaded yet.';

      const { object } = await generateObject({
        model: google('gemini-3.5-flash'),
        schema: GenerationSchema,
        prompt: `
          You are an elite university intelligence analyst. 
          Generate a comprehensive, highly qualitative profile for ${uni.name} located in ${uni.city}, ${uni.country}.
          Global Ranking roughly: ${uni.global_ranking}.

          We need a Wikipedia-like summary combined with real student sentiment and practical advice.
          
          CRITICAL INSTRUCTIONS:
          - Never invent facts. Summarize known information from reliable sources (Wikipedia, rankings, Reddit, student forums).
          - Be objective. Produce balanced pros and cons.
          - 'student_quotes' should reflect common themes discussed by students online (e.g. housing shortages, great professors, intense workload).
          - For 'programs_intelligence', provide insights ONLY for these existing programs if applicable: ${programsListContext}.
          - Return a realistic 'student_sentiment_score' out of 100 based on general online reputation.
          
          ANTI-HALLUCINATION RULES FOR TUITION & ADMISSIONS:
          - All tuition values MUST be mathematically converted to EUR before outputting the final integer.
          - Public universities in zero-tuition countries (e.g., Germany, Austria) MUST output 0 for tuition. 
          - Elite US private institutions (e.g., MIT, Harvard) MUST output realistic standard tuition (e.g., 50,000+ EUR), not lowball estimates. 
          - UK universities MUST separate domestic vs. international fees accurately.
        `
      });

      // Insert Profile
      const { error: insertProfError } = await supabase.from('university_profiles').insert({
        university_id: uni.id,
        ...object.profile
      });

      if (insertProfError) {
        console.error(`❌ DB Error inserting profile for ${uni.name}:`, insertProfError.message);
        continue;
      }

      // Insert Sources
      if (object.sources && object.sources.length > 0) {
        const sourceInserts = object.sources.map(s => ({
          university_id: uni.id,
          source_type: s.source_type,
          url: s.url,
          title: s.title,
          confidence_score: s.confidence_score
        }));
        await supabase.from('university_sources').insert(sourceInserts);
      }

      // Insert Program Intelligence (if matching programs exist)
      if (object.programs_intelligence && programsData && programsData.length > 0) {
        const progIntelInserts = [];
        for (const intel of object.programs_intelligence) {
          // Find matching program ID
          const matchedProgram = programsData.find(p => p.title.toLowerCase() === intel.program_title.toLowerCase() && p.degree_level === intel.degree_level);
          if (matchedProgram) {
            progIntelInserts.push({
              program_id: matchedProgram.id,
              known_for: intel.known_for,
              career_prospects: intel.career_prospects,
              difficulty: intel.difficulty,
              industry_links: intel.industry_links
            });

            // Update the programs table with the new tuition and admissions data
            await supabase.from('programs').update({
              tuition_domestic: intel.tuition_domestic,
              tuition_international: intel.tuition_international,
              admission_requirements: intel.admission_requirements || {}
            }).eq('id', matchedProgram.id);
          }
        }
        
        if (progIntelInserts.length > 0) {
          await supabase.from('program_intelligence').insert(progIntelInserts);
        }
      }

      console.log(`✅ Successfully generated and inserted intelligence for ${uni.name}`);
      // Wait 15 seconds between universities to avoid Free Tier rate limits (15 RPM)
      await new Promise(resolve => setTimeout(resolve, 15000));

    } catch (err: any) {
      console.error(`❌ AI Generation Failed for ${uni.name}:`, err.message || err);
    }
  }

  console.log(`\n🎉 Batch complete.`);
}

run();
