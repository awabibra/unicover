import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env.local
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
// We use the service role key or anon key to insert. We'll use ANON key but bypass RLS if needed, or assume RLS allows insert for this script 
// (Wait, the user's setup only has anon key. We should use it, but universities requires auth? Actually, I didn't set an INSERT policy for universities. I'll need to check or just use anon. I'll add the service key if it exists, or just anon for now. If it fails, we can add a bypass.)
// Actually, let's just use the Anon key, but RLS on Universities only has "SELECT". We need to bypass RLS or write a SQL script instead of direct insert. 
// Writing a massive SQL script might be safer so the user can just copy-paste it into their Supabase Dashboard!
// Yes! The user already knows how to run SQL in the dashboard. Let's make this script generate a 'generated_seed.sql' file!

import * as fs from 'fs';

// 1. Hardcoded target array for deep generation
const TARGET_UNIVERSITIES = [
  // Europe (Focus on Low/Zero Tuition & New TUM Fees)
  "TU Munich",
  "ETH Zurich",
  "LMU Munich",
  "RWTH Aachen",
  "TU Wien",
  "University of Helsinki",
  "NTNU Norway",
  "KU Leuven",

  // Middle East & Asia (Focus on Fully Funded)
  "KAUST (King Abdullah University of Science and Technology)",
  "MBZUAI (Mohamed bin Zayed University of Artificial Intelligence)",
  "King Fahd University of Petroleum and Minerals (KFUPM)",
  "Qatar University",
  "National University of Singapore",
  "Tsinghua University",

  // USA (Need-Blind & Elite)
  "Harvard University",
  "Massachusetts Institute of Technology (MIT)",
  "Stanford University",
  "Princeton University",
  "Amherst College"
];

// 2. Strict Zod Schema definition
const GenerationSchema = z.object({
  university: z.object({
    slug: z.string(),
    name: z.string(),
    country: z.string(),
    city: z.string(),
    lat: z.number().describe("Latitude of the university campus"),
    lng: z.number().describe("Longitude of the university campus"),
    global_ranking: z.number().int(),
    ecosystem: z.enum(['global_hub', 'traditional_crucible', 'emerging_frontier']),
    image_url: z.string().describe("A realistic unsplash or picsum placeholder image URL, e.g., https://picsum.photos/seed/tum/1200/800")
  }),
  programs: z.array(z.object({
    title: z.string(),
    degree_level: z.enum(["Bachelor's", "Master's", "PhD"]),
    duration_months: z.number().int(),
    tuition_per_year: z.number().int().describe("Tuition in EUR per year. If it's free, put 0. NOTE: TUM charges 2000-6000 EUR for non-EU students as of 2024."),
    instruction_language: z.string(),
    core_disciplines: z.array(z.string()).describe("e.g. ['Computer Science', 'Engineering']")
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
  console.log("🚀 Starting AI Data Ingestion Pipeline...");
  let sqlOutput = "-- AI GENERATED SEED DATA\n\n";

  for (const uniName of TARGET_UNIVERSITIES) {
    console.log(`\nGenerating data for ${uniName}...`);
    
    try {
      const { object } = await generateObject({
        model: google('gemini-3.5-flash'),
        schema: GenerationSchema,
        prompt: `
          You are an elite university data compiler. Generate highly accurate, up-to-date (2026) data for ${uniName}.
          
          CRITICAL INSTRUCTIONS:
          - Ensure tuition costs are accurate for international students. 
          - TU Munich (TUM) introduced tuition fees of €2,000 - €6,000 per semester for non-EU students starting Winter 2024/2025. Reflect this.
          - KAUST, MBZUAI are fully funded with high stipends (€2,000+).
          - US Need-Blind schools like Harvard should have high tuition (€60,000+) but include a 'Fully Funded' Need-Blind Scholarship for 'ALL' citizenships.
          - European schools like ETH Zurich or RWTH Aachen generally have low semester fees (around €1,500/year or less), which translates to Partial or Zero Tuition depending on exact numbers.
        `
      });

      // Convert the generated object into SQL statements
      const uniUuid = `gen_random_uuid()`; 
      const crypto = require('crypto');
      const uniId = crypto.randomUUID();
      
      sqlOutput += `\n-- ${object.university.name}\n`;
      sqlOutput += `INSERT INTO universities (id, slug, name, country, city, lat, lng, global_ranking, ecosystem, image_url) VALUES ('${uniId}', '${object.university.slug}', '${object.university.name.replace(/'/g, "''")}', '${object.university.country.replace(/'/g, "''")}', '${object.university.city.replace(/'/g, "''")}', ${object.university.lat}, ${object.university.lng}, ${object.university.global_ranking}, '${object.university.ecosystem}', '${object.university.image_url}');\n`;

      const programIds: string[] = [];

      for (let i = 0; i < object.programs.length; i++) {
        const p = object.programs[i];
        const progId = crypto.randomUUID();
        programIds.push(progId);
        sqlOutput += `INSERT INTO programs (id, university_id, title, degree_level, duration_months, tuition_per_year, instruction_language, core_disciplines) VALUES ('${progId}', '${uniId}', '${p.title.replace(/'/g, "''")}', '${p.degree_level.replace(/'/g, "''")}', ${p.duration_months}, ${p.tuition_per_year}, '${p.instruction_language.replace(/'/g, "''")}', '{"${p.core_disciplines.join('","')}"}');\n`;
      }

      for (const s of object.scholarships) {
        const progIdRef = s.program_index >= 0 && s.program_index < programIds.length ? `'${programIds[s.program_index]}'` : 'NULL';
        sqlOutput += `INSERT INTO scholarships (university_id, program_id, name, funding_type, monthly_stipend_eur, eligible_citizenships, extracurricular_requirements) VALUES ('${uniId}', ${progIdRef}, '${s.name.replace(/'/g, "''")}', '${s.funding_type}', ${s.monthly_stipend_eur}, '{"${s.eligible_citizenships.join('","')}"}', '{"${s.extracurricular_requirements.join('","')}"}');\n`;
      }

    } catch (err) {
      console.error(`❌ Failed to generate data for ${uniName}`, err);
    }
  }

  const outputPath = path.join(process.cwd(), 'supabase', 'generated_seed.sql');
  fs.writeFileSync(outputPath, sqlOutput);
  console.log(`\n✅ Finished generating data. Output saved to ${outputPath}`);
}

run();
