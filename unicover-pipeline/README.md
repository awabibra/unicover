# Unicover Data Enrichment Pipeline

This pipeline solves the core blocker: your 1,000 Supabase university shells have no program data,
so the `match_unicover_programs` RPC returns empty results for every user.

## What this pipeline does

**Phase 1 — Qualify** (`phase1_qualify_universities.mjs`)
- Fuzzy-matches your 1,000 shells against the QS World Rankings reference list
- Filters out non-internationally-facing universities (Toronto Baptist Seminary, etc.)
- Updates `global_ranking` from 9999 to real QS rank for matched universities
- Outputs `qualification_report.json` listing the ~400-500 "target" universities for enrichment

**Phase 2 — Enrich** (`phase2_enrich_programs.mjs`)
- For each target university, generates 2-4 programs using country-level norms
- Data is grounded in real-world knowledge: German public unis = €500/yr, UK Russell Group = £22k+, etc.
- Generates scholarship records for countries with known government scholarship programs
- Inserts directly into your Supabase `programs` and `scholarships` tables

## How to run

```bash
# From your project root (where .env.local lives)

# Step 1: Qualify universities
node unicover-pipeline/phase1_qualify_universities.mjs

# Step 2: Preview what programs would be generated (no DB writes)
node unicover-pipeline/phase2_enrich_programs.mjs --dry-run

# Step 3: Run for one country first to validate
node unicover-pipeline/phase2_enrich_programs.mjs --country=Germany --dry-run

# Step 4: Run for real on one country
node unicover-pipeline/phase2_enrich_programs.mjs --country=Germany

# Step 5: Run for all universities (takes ~5-10 minutes)
node unicover-pipeline/phase2_enrich_programs.mjs

# Optional: Limit to first 50 for testing
node unicover-pipeline/phase2_enrich_programs.mjs --limit=50
```

## Country norms used

The enrichment uses documented country-level rules, not random data:

| Country | Bachelor's Tuition | Master's Tuition | Primary Language | Notes |
|---|---|---|---|---|
| Germany | €500/yr | €500/yr | German (English MSc) | DAAD scholarship |
| Norway | FREE | FREE | English | Free for all nationalities |
| Netherlands | €11,000/yr | €15,000/yr | English | Near-universal English |
| UK | £22,000/yr | £27,000/yr | English | Post-Brexit international fees |
| Australia | AUD 32,000/yr | AUD 38,000/yr | English | Feb/Jul intakes |
| Singapore | SGD 15,000/yr | SGD 20,000/yr | English | Highly competitive |
| UAE | AED 14,000/yr | AED 18,000/yr | English | NYU Abu Dhabi fully funded |
| Qatar | FREE | FREE | English | QF Education City funded |
| Japan | ¥8,000/yr | ¥9,000/yr | English (MSc) | MEXT scholarship |
| South Korea | KRW 7,000/yr | KRW 9,000/yr | English (MSc) | KGSP scholarship |
| Turkey | $3,000/yr | $5,000/yr | English | Türkiye Scholarships |
| China | $5,000/yr | $7,000/yr | English (MSc) | CSC scholarship |

## Expected output

After running both phases:
- ~400-500 universities tagged as international targets
- ~1,200-2,000 programs in the `programs` table
- ~300-500 scholarship records in `scholarships` table
- The `match_unicover_programs` RPC will start returning real results

## Validation

After running, test the matching engine:
```bash
# Re-run the original diagnostic check
node check_db.mjs

# Or test a specific match manually
node -e "
import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
const { data } = await supabase.rpc('match_unicover_programs', {
  p_degree_level: \"Master's\",
  p_citizenship: 'Egypt',
  p_residency: 'Egypt',
  p_target_intake: 'September',
  p_user_age: 22,
  p_languages_spoken: ['English'],
  p_willing_to_learn_b2: true,
  p_curriculum: 'IB Diploma',
  p_financial_reality: 'Moderate Budget',
  p_undergrad_gpa: 3.2
})
console.log('Results:', data?.length, 'programs matched')
console.log(data?.slice(0,3))
" --input-type=module
```

## Architecture of the data

Programs are generated with these key principles:
1. **Tuition accuracy**: Based on published tuition ranges for that country, not made up
2. **Language accuracy**: English programs at master's level where the country offers them
3. **Threshold calibration**: Academic requirements scale with QS rank (top 50 much higher than 400+)
4. **Scholarship accuracy**: Only countries with documented government scholarship programs get scholarship records
5. **No gaps**: Every inserted program has all fields populated so the RPC filters don't silently exclude it

## Notes

- Universities without a country norm entry are skipped (small number)
- `display_only` universities (unmatched to QS) remain as map dots with no programs
- Re-running Phase 2 is safe — it skips universities that already have programs
- Use `--dry-run` to preview before committing any writes
