import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

const supabase = createClient(supabaseUrl, supabaseKey)

async function check() {
  const { count: uCount, error: uErr } = await supabase.from('universities').select('*', { count: 'exact', head: true })
  console.log('Universities count:', uCount, uErr || '')
  
  const { count: pCount, error: pErr } = await supabase.from('programs').select('*', { count: 'exact', head: true })
  console.log('Programs count:', pCount, pErr || '')
  
  // Try to see if match_unicover_programs RPC exists by making a dummy call
  const { data: rpcData, error: rpcErr } = await supabase.rpc('match_unicover_programs', {
    p_degree_level: "Bachelor's",
    p_citizenship: 'US',
    p_residency: 'US',
    p_target_intake: 'September',
    p_user_age: 18,
    p_languages_spoken: ['English'],
    p_willing_to_learn_b2: false,
    p_curriculum: 'IB Diploma',
    p_financial_reality: 'Moderate Budget'
  })
  if (rpcErr) {
    console.log('RPC Error:', rpcErr.message)
  } else {
    console.log('RPC exists! Returned rows:', rpcData ? rpcData.length : 0)
  }
}
check()
