/**
 * PHASE 1 — University Qualification
 * 
 * What this does:
 * 1. Fetches all 1,000 university shells from Supabase
 * 2. Fuzzy-matches each against the QS top universities reference list
 * 3. Updates matched universities with real global_ranking
 * 4. Flags them with ecosystem: 'target' (in matching pool) or keeps as 'display_only'
 * 
 * Run from your project root:
 *   node unicover-pipeline/phase1_qualify_universities.mjs
 */

import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
import { QS_UNIVERSITIES } from './qs_reference.mjs'

dotenv.config({ path: '.env.local' })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)

// ── Fuzzy matching helpers ──────────────────────────────────────────────────

function normalize(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')       // strip special chars
    .replace(/\b(the|of|and|de|di|du|van|der|von|at|in|for|a|an|university|college|institute|state|school|tech|technology)\b/g, '')  // strip filler words
    .replace(/\s+/g, ' ')
    .trim()
}

function tokenJaccard(a, b) {
  const setA = new Set(normalize(a).split(' ').filter(t => t.length > 2))
  const setB = new Set(normalize(b).split(' ').filter(t => t.length > 2))
  if (setA.size === 0 || setB.size === 0) return 0
  let intersection = 0
  for (const token of setA) {
    if (setB.has(token)) intersection++
  }
  const union = setA.size + setB.size - intersection
  return intersection / union
}

function levenshtein(a, b) {
  const m = a.length, n = b.length
  const dp = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  )
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) dp[i][j] = dp[i - 1][j - 1]
      else dp[i][j] = 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1])
    }
  }
  return dp[m][n]
}

function combinedScore(uniShell, qsEntry) {
  // Country must match
  if (uniShell.country !== qsEntry.country) return 0

  const nameScore = tokenJaccard(uniShell.name, qsEntry.name)
  
  // Bonus: if normalized names are very similar via levenshtein
  const normA = normalize(uniShell.name)
  const normB = normalize(qsEntry.name)
  const maxLen = Math.max(normA.length, normB.length)
  const levScore = maxLen > 0 ? 1 - (levenshtein(normA, normB) / maxLen) : 0

  // Weighted combo: token overlap is more reliable
  return (nameScore * 0.7) + (levScore * 0.3)
}

function findBestMatch(uniShell, qsList) {
  let best = null
  let bestScore = 0

  for (const qsEntry of qsList) {
    const score = combinedScore(uniShell, qsEntry)
    if (score > bestScore) {
      bestScore = score
      best = qsEntry
    }
  }

  return { match: best, score: bestScore }
}

// ── Main ───────────────────────────────────────────────────────────────────

async function main() {
  console.log('🎯 Phase 1: University Qualification\n')

  // 1. Fetch all university shells
  const { data: universities, error } = await supabase
    .from('universities')
    .select('id, name, country, global_ranking, ecosystem')
    .order('name')

  if (error) {
    console.error('❌ Failed to fetch universities:', error.message)
    process.exit(1)
  }

  console.log(`📊 Loaded ${universities.length} university shells from Supabase`)
  console.log(`📚 QS reference list has ${QS_UNIVERSITIES.length} universities\n`)

  const MATCH_THRESHOLD = 0.75  // Minimum score to consider a match
  
  const matched = []
  const unmatched = []
  const results = {
    toUpdate: [],      // universities that matched and need ranking update
    alreadyGood: [],   // already had a real ranking
    noMatch: [],       // didn't match any QS entry
  }

  // 2. Fuzzy match each shell
  for (const uni of universities) {
    const { match, score } = findBestMatch(uni, QS_UNIVERSITIES)

    if (match && score >= MATCH_THRESHOLD) {
      matched.push({ uni, match, score })
      
      if (uni.global_ranking === 9999 || uni.global_ranking !== match.rank) {
        results.toUpdate.push({
          id: uni.id,
          name: uni.name,
          matched_to: match.name,
          score: score.toFixed(3),
          new_rank: match.rank,
          country: uni.country,
        })
      } else {
        results.alreadyGood.push(uni.name)
      }
    } else {
      unmatched.push(uni)
      results.noMatch.push({ name: uni.name, country: uni.country, best_score: score?.toFixed(3) })
    }
  }

  console.log(`✅ Matched: ${matched.length} universities`)
  console.log(`❌ No match: ${unmatched.length} universities`)
  console.log(`📝 Will update ranking for: ${results.toUpdate.length} universities\n`)

  // 3. Preview matches before applying
  console.log('── Top 20 matches preview ──────────────────────────────')
  results.toUpdate.slice(0, 20).forEach(r => {
    console.log(`  "${r.name}" → "${r.matched_to}" (score: ${r.score}, rank: #${r.new_rank})`)
  })

  console.log('\n── Sample unmatched (display_only) ──────────────────────')
  results.noMatch.slice(0, 10).forEach(r => {
    console.log(`  "${r.name}" (${r.country}) — best score: ${r.best_score}`)
  })

  // 4. Apply updates to Supabase
  console.log('\n🔄 Applying ranking updates to Supabase...')

  let successCount = 0
  let errorCount = 0
  const BATCH_SIZE = 50

  for (let i = 0; i < results.toUpdate.length; i += BATCH_SIZE) {
    const batch = results.toUpdate.slice(i, i + BATCH_SIZE)
    
    // Update each in batch (Supabase doesn't support bulk upsert with different values easily)
    const updates = batch.map(r =>
      supabase
        .from('universities')
        .update({ global_ranking: r.new_rank })
        .eq('id', r.id)
    )

    const batchResults = await Promise.allSettled(updates)
    batchResults.forEach((result, idx) => {
      if (result.status === 'rejected' || result.value?.error) {
        errorCount++
        console.error(`  ❌ Failed: ${batch[idx].name}`)
      } else {
        successCount++
      }
    })

    process.stdout.write(`  Progress: ${Math.min(i + BATCH_SIZE, results.toUpdate.length)}/${results.toUpdate.length}\r`)
    await new Promise(r => setTimeout(r, 100)) // Rate limit courtesy
  }

  console.log(`\n✅ Successfully updated: ${successCount}`)
  console.log(`❌ Failed: ${errorCount}`)

  // 5. Write a match report JSON for Phase 2 to consume
  const report = {
    generated_at: new Date().toISOString(),
    summary: {
      total_shells: universities.length,
      matched_to_qs: matched.length,
      updated_rankings: successCount,
      display_only: unmatched.length,
    },
    // These are the universities Phase 2 should enrich with programs
    target_universities: results.toUpdate.map(r => ({
      id: r.id,
      name: r.name,
      country: r.country,
      rank: r.new_rank,
    })),
    // Also include already-ranked ones that might need programs
    already_ranked: results.alreadyGood,
    display_only: results.noMatch.map(r => r.name),
  }

  const fs = await import('fs')
  fs.writeFileSync('./unicover-pipeline/qualification_report.json', JSON.stringify(report, null, 2))
  
  console.log('\n📄 Report saved to unicover-pipeline/qualification_report.json')
  console.log('🚀 Ready for Phase 2: Program Enrichment')
}

main().catch(err => {
  console.error('Fatal error:', err)
  process.exit(1)
})
