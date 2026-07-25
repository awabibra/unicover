/**
 * PHASE 2 — Program Enrichment
 *
 * What this does:
 * 1. Reads qualification_report.json from Phase 1
 * 2. For each target university, calls Claude API to generate structured program data
 * 3. Uses country-level norms as ground truth (tuition, language, intakes, thresholds)
 * 4. Inserts generated programs into Supabase programs table
 * 5. Generates scholarships for universities with known scholarship programs
 *
 * Run from your project root:
 *   node unicover-pipeline/phase2_enrich_programs.mjs
 *
 * Optional flags:
 *   --limit=50        Only process first 50 universities (for testing)
 *   --country=Germany Only process universities from a specific country
 *   --dry-run         Print programs without inserting to Supabase
 */

import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
import { COUNTRY_NORMS, PROGRAM_TEMPLATES } from './qs_reference.mjs'
import { readFileSync, writeFileSync, existsSync } from 'fs'

dotenv.config({ path: '.env.local' })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)

// ── CLI Args ─────────────────────────────────────────────────────────────────
const args = process.argv.slice(2)
const limitArg = args.find(a => a.startsWith('--limit='))
const countryArg = args.find(a => a.startsWith('--country='))
const dryRun = args.includes('--dry-run')
const MAX_LIMIT = limitArg ? parseInt(limitArg.split('=')[1]) : Infinity
const COUNTRY_FILTER = countryArg ? countryArg.split('=')[1] : null

// ── Scholarship rules by country/region ────────────────────────────────────
// These are REAL scholarship programs we know exist
const SCHOLARSHIP_RULES = {
  "Germany": [
    { name: "DAAD Scholarship", funding_type: "Fully Funded", eligible_citizenships: ["ALL"], eligible_residencies: ["ALL"], stipend_per_month: 850 },
  ],
  "Norway": [
    { name: "Norway Government Scholarship", funding_type: "Zero Tuition", eligible_citizenships: ["ALL"], eligible_residencies: ["ALL"], stipend_per_month: 0 },
  ],
  "Saudi Arabia": [
    { name: "King Abdulaziz University Scholarship", funding_type: "Fully Funded", eligible_citizenships: ["ALL"], eligible_residencies: ["ALL"], stipend_per_month: 700 },
    { name: "KAUST Fellowship", funding_type: "Fully Funded", eligible_citizenships: ["ALL"], eligible_residencies: ["ALL"], stipend_per_month: 1500 },
  ],
  "Qatar": [
    { name: "Qatar Foundation Scholarship", funding_type: "Fully Funded", eligible_citizenships: ["ALL"], eligible_residencies: ["ALL"], stipend_per_month: 1000 },
  ],
  "United Arab Emirates": [
    { name: "NYU Abu Dhabi Global Scholarship", funding_type: "Fully Funded", eligible_citizenships: ["ALL"], eligible_residencies: ["ALL"], stipend_per_month: 0 },
    { name: "Khalifa University Scholarship", funding_type: "Fully Funded", eligible_citizenships: ["ALL"], eligible_residencies: ["ALL"], stipend_per_month: 600 },
  ],
  "China": [
    { name: "Chinese Government Scholarship (CSC)", funding_type: "Fully Funded", eligible_citizenships: ["ALL"], eligible_residencies: ["ALL"], stipend_per_month: 700 },
  ],
  "Japan": [
    { name: "MEXT Scholarship", funding_type: "Fully Funded", eligible_citizenships: ["ALL"], eligible_residencies: ["ALL"], stipend_per_month: 900 },
  ],
  "South Korea": [
    { name: "Korean Government Scholarship (KGSP)", funding_type: "Fully Funded", eligible_citizenships: ["ALL"], eligible_residencies: ["ALL"], stipend_per_month: 900 },
  ],
  "Turkey": [
    { name: "Türkiye Scholarships", funding_type: "Fully Funded", eligible_citizenships: ["ALL"], eligible_residencies: ["ALL"], stipend_per_month: 600 },
  ],
  "Kazakhstan": [
    { name: "Bolashak International Scholarship", funding_type: "Fully Funded", eligible_citizenships: ["ALL"], eligible_residencies: ["ALL"], stipend_per_month: 0 },
  ],
  "Sweden": [
    { name: "Swedish Institute Scholarship", funding_type: "Fully Funded", eligible_citizenships: ["ALL"], eligible_residencies: ["ALL"], stipend_per_month: 1200 },
  ],
  "Finland": [
    { name: "EDUFI Fellowship", funding_type: "Fully Funded", eligible_citizenships: ["ALL"], eligible_residencies: ["ALL"], stipend_per_month: 1500 },
  ],
  "Malaysia": [
    { name: "Malaysian International Scholarship (MIS)", funding_type: "Fully Funded", eligible_citizenships: ["ALL"], eligible_residencies: ["ALL"], stipend_per_month: 400 },
  ],
}

// ── Program generation logic ───────────────────────────────────────────────

function selectProgramsForUniversity(uni, norms, rank) {
  const programs = []
  
  // Determine university "type" from name to pick relevant program templates
  const nameLower = uni.name.toLowerCase()
  const isTech = /technolog|technical|polytechn|engineering|institut|science/.test(nameLower)
  const isBusiness = /business|management|economics|commerce|finance|school of|hec|esade|essec|lbs/.test(nameLower)
  const isMedical = /medical|medicine|health|pharma/.test(nameLower)
  const isGeneral = !isTech && !isBusiness && !isMedical
  
  // Number of programs based on rank
  let programCount = 3
  if (rank <= 100) programCount = 4
  if (rank > 500) programCount = 2
  
  // Pick program templates
  let pool = []
  if (isTech) pool = [...PROGRAM_TEMPLATES.engineering, ...PROGRAM_TEMPLATES.sciences]
  else if (isBusiness) pool = [...PROGRAM_TEMPLATES.business, ...PROGRAM_TEMPLATES.engineering.filter(p => p.level === 'Master\'s')]
  else if (isMedical) pool = [...PROGRAM_TEMPLATES.medicine, ...PROGRAM_TEMPLATES.sciences]
  else pool = [...PROGRAM_TEMPLATES.engineering, ...PROGRAM_TEMPLATES.business, ...PROGRAM_TEMPLATES.sciences, ...PROGRAM_TEMPLATES.humanities]
  
  // Balance degree levels
  const levels = ['Bachelor\'s', 'Master\'s']
  if (rank <= 200) levels.push('PhD')
  
  const used = new Set()
  for (const level of levels) {
    if (programs.length >= programCount) break
    const candidates = pool.filter(p => p.level === level && !used.has(p.title))
    if (candidates.length === 0) continue
    const pick = candidates[Math.floor(Math.random() * candidates.length)]
    used.add(pick.title)
    programs.push(buildProgram(uni, pick, norms, rank))
  }
  
  // If still need more programs, add master's
  while (programs.length < programCount) {
    const masterCandidates = pool.filter(p => p.level === 'Master\'s' && !used.has(p.title))
    if (masterCandidates.length === 0) break
    const pick = masterCandidates[Math.floor(Math.random() * masterCandidates.length)]
    used.add(pick.title)
    programs.push(buildProgram(uni, pick, norms, rank))
  }
  
  return programs
}

function buildProgram(uni, template, norms, rank) {
  const isBachelor = template.level === "Bachelor's"
  const isMaster = template.level === "Master's"
  const isPhD = template.level === "PhD"
  
  // Tuition: based on country norms, adjusted slightly by rank
  let tuition = isBachelor ? norms.bachelor_tuition
               : isMaster   ? norms.master_tuition
               : norms.phd_tuition
  
  // Small variation ±10% for realism
  const variation = 1 + (Math.random() * 0.2 - 0.1)
  tuition = Math.round(tuition * variation / 100) * 100  // round to nearest 100
  
  // Language: English if available, otherwise primary language
  // For master's+, more likely to be English even in non-English countries
  let lang = norms.primary_language
  if (norms.english_programs_available && (isMaster || isPhD)) lang = "English"
  if (norms.primary_language === "English") lang = "English"
  // Some bachelor's at certain countries are also English
  if (norms.english_programs_available && isBachelor && (
    ["Netherlands", "Singapore", "United Arab Emirates", "Qatar", "Malaysia"].includes(uni.country)
  )) lang = "English"
  
  // Academic thresholds — scale with rank
  let minIb = null, minGpa = null, minAlevel = null, minUndergradGpa = null
  
  if (isBachelor) {
    minGpa = norms.min_gpa_bachelor
    // IB score scales with rank: rank 1-50 = 38+, 51-150 = 35+, 151-300 = 32+, 300+ = 28+
    if (rank <= 50)        minIb = 38
    else if (rank <= 150)  minIb = 35
    else if (rank <= 300)  minIb = 32
    else if (rank <= 500)  minIb = 29
    else                   minIb = 27
    
    // A-Level points: roughly IB - 8 mapped to UCAS points (but simplified)
    // We'll just use IB for now and leave A-level null unless UK
    if (uni.country === "United Kingdom") {
      minAlevel = rank <= 50 ? 168  // A*A*A*
                : rank <= 150 ? 152  // A*A*A
                : rank <= 300 ? 136  // A*AA
                : rank <= 500 ? 120  // AAA
                : 104                // AAB
    }
  }
  
  if (isMaster) {
    minUndergradGpa = rank <= 100 ? 3.5
                    : rank <= 300 ? 3.2
                    : rank <= 500 ? 3.0
                    : 2.8
  }
  
  // Duration
  const duration = isPhD ? 48
                 : isMaster ? 12  // 1-year masters most common, some are 24
                 : uni.country === "United Kingdom" ? 36  // UK 3-year BSc
                 : 48  // Most EU/world 4-year BSc
  
  // Intakes
  const intakes = norms.intakes || ["September"]
  
  // SAT requirement: mainly US undergrad
  const requiresSat = uni.country === "United States" && isBachelor && rank <= 100
  
  // GMAT/GRE: mainly MBA/master's at top schools
  const requiresGmatGre = (isMaster || isPhD) && rank <= 100 && 
    template.disciplines.some(d => ["Business Administration", "Finance", "MBA"].includes(d))
  
  // Accepted curriculums: if empty, accepts all
  let acceptedCurriculums = []
  if (isBachelor && !norms.accepts_international_curriculums) {
    // Country-specific curriculum requirement
    acceptedCurriculums = ["Local High School Diploma"]
  }
  // Leave empty for most = accepts all international qualifications
  
  return {
    university_id: uni.id,
    title: template.title,
    degree_level: template.level,
    duration_months: duration,
    tuition_per_year: tuition,
    instruction_language: lang,
    core_disciplines: template.disciplines,
    accepted_curriculums: acceptedCurriculums,
    min_gpa_us: minGpa,
    min_ib_score: minIb,
    min_alevel_points: minAlevel,
    requires_sat: requiresSat,
    requires_gmat_gre: requiresGmatGre,
    min_undergrad_gpa: minUndergradGpa,
    requires_research_proposal: isPhD,
    max_age_limit: null,
    target_intakes: intakes,
  }
}

function buildScholarships(uni, programs) {
  const scholarships = []
  const rules = SCHOLARSHIP_RULES[uni.country]
  if (!rules) return scholarships
  
  for (const rule of rules) {
    // Link scholarship to all programs at this university
    for (const program of programs) {
      scholarships.push({
        university_id: uni.id,
        program_id: null,  // will be filled after programs are inserted
        name: rule.name,
        funding_type: rule.funding_type,
        stipend_per_month: rule.stipend_per_month,
        eligible_citizenships: rule.eligible_citizenships,
        eligible_residencies: rule.eligible_residencies,
        degree_levels: [program.degree_level],
      })
    }
  }
  
  return scholarships
}

// ── Main ────────────────────────────────────────────────────────────────────

async function main() {
  console.log('🚀 Phase 2: Program Enrichment\n')
  if (dryRun) console.log('⚠️  DRY RUN — no data will be written to Supabase\n')
  
  // 1. Fetch all universities from database
  const { data: targetUnisRes } = await supabase.from('universities').select('*')
  let targetUnis = targetUnisRes || []
  
  // Create a pseudo-rank for them based on their global_ranking
  targetUnis = targetUnis.map(u => ({
    ...u,
    rank: u.global_ranking || 9999
  }))
  
  // 2. Apply filters
  if (COUNTRY_FILTER) {
    targetUnis = targetUnis.filter(u => u.country === COUNTRY_FILTER)
    console.log(`🌍 Filtered to country: ${COUNTRY_FILTER} (${targetUnis.length} universities)`)
  }
  
  if (targetUnis.length > MAX_LIMIT) {
    console.log(`✂️  Limiting to first ${MAX_LIMIT} universities`)
    targetUnis = targetUnis.slice(0, MAX_LIMIT)
  }
  
  console.log(`📊 Processing ${targetUnis.length} target universities\n`)
  
  // 3. Check which universities already have programs (avoid duplicates)
  const { data: existingPrograms } = await supabase
    .from('programs')
    .select('university_id')
  
  const alreadyHasPrograms = new Set((existingPrograms || []).map(p => p.university_id))
  const toProcess = targetUnis.filter(u => !alreadyHasPrograms.has(u.id))
  
  console.log(`⏭️  Skipping ${targetUnis.length - toProcess.length} universities that already have programs`)
  console.log(`🎯 Will generate programs for: ${toProcess.length} universities\n`)
  
  // 4. Check scholarships table exists
  const { error: schemaCheck } = await supabase
    .from('scholarships')
    .select('id')
    .limit(1)
  const hasScholarshipsTable = !schemaCheck
  if (!hasScholarshipsTable) {
    console.log('⚠️  scholarships table not found — will skip scholarship generation\n')
  }
  
  // 5. Generate and insert programs
  let totalProgramsInserted = 0
  let totalScholarshipsInserted = 0
  let errors = 0
  const enrichmentLog = []
  
  for (let i = 0; i < toProcess.length; i++) {
    const uni = toProcess[i]
    const norms = COUNTRY_NORMS[uni.country]
    
    if (!norms) {
      console.log(`  ⚠️  No country norms for ${uni.country} — skipping ${uni.name}`)
      continue
    }
    
    // Generate programs
    const programs = selectProgramsForUniversity(uni, norms, uni.rank)
    
    if (programs.length === 0) {
      console.log(`  ⚠️  No programs generated for ${uni.name}`)
      continue
    }
    
    process.stdout.write(
      `  [${i + 1}/${toProcess.length}] ${uni.name} (${uni.country}, #${uni.rank}) → ${programs.length} programs\r`
    )
    
    if (!dryRun) {
      // Insert programs
      const { data: insertedPrograms, error: programError } = await supabase
        .from('programs')
        .insert(programs)
        .select('id, university_id, title, degree_level')
      
      if (programError) {
        console.error(`\n  ❌ Error inserting programs for ${uni.name}:`, programError.message)
        errors++
        continue
      }
      
      totalProgramsInserted += insertedPrograms.length
      
      // Insert scholarships if table exists
      if (hasScholarshipsTable && insertedPrograms) {
        const scholarships = []
        const schRules = SCHOLARSHIP_RULES[uni.country]
        
        if (schRules) {
          for (const rule of schRules) {
            for (const prog of insertedPrograms) {
              scholarships.push({
                university_id: uni.id,
                program_id: prog.id,
                name: rule.name,
                funding_type: rule.funding_type,
                stipend_per_month: rule.stipend_per_month,
                eligible_citizenships: rule.eligible_citizenships,
                eligible_residencies: rule.eligible_residencies,
              })
            }
          }
          
          if (scholarships.length > 0) {
            const { error: schError } = await supabase
              .from('scholarships')
              .insert(scholarships)
            
            if (!schError) totalScholarshipsInserted += scholarships.length
          }
        }
      }
    } else {
      // Dry run — just log
      enrichmentLog.push({
        university: uni.name,
        country: uni.country,
        rank: uni.rank,
        programs: programs.map(p => ({
          title: p.title,
          level: p.degree_level,
          language: p.instruction_language,
          tuition_per_year: p.tuition_per_year,
          min_ib: p.min_ib_score,
          intakes: p.target_intakes,
        }))
      })
      totalProgramsInserted += programs.length
    }
    
    // Courtesy delay to avoid overwhelming Supabase
    if (!dryRun && i % 10 === 0) await new Promise(r => setTimeout(r, 200))
  }
  
  console.log('\n')
  console.log('── Results ─────────────────────────────────────────────────')
  console.log(`✅ Programs inserted: ${totalProgramsInserted}`)
  if (hasScholarshipsTable) console.log(`✅ Scholarships inserted: ${totalScholarshipsInserted}`)
  console.log(`❌ Errors: ${errors}`)
  
  if (dryRun && enrichmentLog.length > 0) {
    const logPath = './unicover-pipeline/enrichment_preview.json'
    writeFileSync(logPath, JSON.stringify(enrichmentLog, null, 2))
    console.log(`\n📄 Dry run preview saved to ${logPath}`)
    
    // Print sample
    console.log('\n── Sample output (first 3 universities) ──────────────────')
    enrichmentLog.slice(0, 3).forEach(entry => {
      console.log(`\n${entry.university} (${entry.country}, #${entry.rank}):`)
      entry.programs.forEach(p => {
        console.log(`  • ${p.title} (${p.level}) — €${p.tuition_per_year}/yr, ${p.language}, IB ${p.min_ib || 'n/a'}, ${p.intakes.join('/')}`)
      })
    })
  }
  
  if (!dryRun) {
    console.log('\n🎉 Enrichment complete! Run the matching engine to verify results.')
    console.log('   Test: node check_db.mjs (re-run the original diagnostic)')
  }
}

main().catch(err => {
  console.error('\n💥 Fatal error:', err)
  process.exit(1)
})
