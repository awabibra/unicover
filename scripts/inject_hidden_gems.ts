import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as fs from 'fs';

dotenv.config({ path: fs.existsSync('.env.local') ? '.env.local' : '.env' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("CRITICAL ERROR: Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment variables.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false }
});

// Highly targeted, verified coordination points for Unicover's exact value proposition
const hiddenGems = [
  // --- AUSTRIA (Low Tuition €726/Sem) ---
  {
    slug: "technical-university-of-vienna-at",
    name: "TU Wien (Technische Universität Wien)",
    country: "Austria",
    city: "Vienna",
    lat: 48.1988,
    lng: 16.3698,
    global_ranking: 180,
    ecosystem: "traditional_crucible",
    image_url: "https://images.unicover.app/unis/tu-wien.jpg"
  },
  {
    slug: "university-of-vienna-at",
    name: "University of Vienna (Universität Wien)",
    country: "Austria",
    city: "Vienna",
    lat: 48.2131,
    lng: 16.3607,
    global_ranking: 130,
    ecosystem: "traditional_crucible",
    image_url: "https://images.unicover.app/unis/uni-wien.jpg"
  },
  
  // --- GERMANY (Zero Tuition) ---
  {
    slug: "technical-university-of-munich-de",
    name: "Technical University of Munich (TUM)",
    country: "Germany",
    city: "Munich",
    lat: 48.1497,
    lng: 11.5654,
    global_ranking: 37,
    ecosystem: "global_hub",
    image_url: "https://images.unicover.app/unis/tum.jpg"
  },
  {
    slug: "ludwig-maximilians-university-munich-de",
    name: "LMU Munich",
    country: "Germany",
    city: "Munich",
    lat: 48.1508,
    lng: 11.5804,
    global_ranking: 54,
    ecosystem: "traditional_crucible",
    image_url: "https://images.unicover.app/unis/lmu.jpg"
  },
  {
    slug: "rwth-aachen-university-de",
    name: "RWTH Aachen University",
    country: "Germany",
    city: "Aachen",
    lat: 50.7780,
    lng: 6.0790,
    global_ranking: 100,
    ecosystem: "traditional_crucible",
    image_url: "https://images.unicover.app/unis/rwth.jpg"
  },

  // --- NORWAY (Zero Tuition for Specific Pathways / Low Living Costs Options) ---
  {
    slug: "university-of-oslo-no",
    name: "University of Oslo",
    country: "Norway",
    city: "Oslo",
    lat: 59.9381,
    lng: 10.7222,
    global_ranking: 117,
    ecosystem: "traditional_crucible",
    image_url: "https://images.unicover.app/unis/oslo.jpg"
  },

  // --- MIDDLE EAST HUBS (Massive Tax-Free Stipends / Fully Funded) ---
  {
    slug: "king-abdullah-university-of-science-and-technology-sa",
    name: "KAUST",
    country: "Saudi Arabia",
    city: "Thuwal",
    lat: 22.3046,
    lng: 39.1022,
    global_ranking: 200,
    ecosystem: "emerging_frontier",
    image_url: "https://images.unicover.app/unis/kaust.jpg"
  },
  {
    slug: "mohamed-bin-zayed-university-of-artificial-intelligence-ae",
    name: "MBZUAI",
    country: "United Arab Emirates",
    city: "Abu Dhabi",
    lat: 24.4244,
    lng: 54.6131,
    global_ranking: 500,
    ecosystem: "emerging_frontier",
    image_url: "https://images.unicover.app/unis/mbzuai.jpg"
  },
  {
    slug: "khalifa-university-ae",
    name: "Khalifa University",
    country: "United Arab Emirates",
    city: "Abu Dhabi",
    lat: 24.4601,
    lng: 54.3996,
    global_ranking: 230,
    ecosystem: "emerging_frontier",
    image_url: "https://images.unicover.app/unis/khalifa.jpg"
  }
];

async function injectGems() {
  console.log("Upserting high-value global targets into Tier 1...");
  
  const { error } = await supabase
    .from('universities')
    .upsert(hiddenGems, { onConflict: 'slug' });

  if (error) {
    console.error("Failed to inject targets:", error.message);
  } else {
    console.log("Successfully loaded regional European and Middle Eastern flagship targets onto the map!");
  }
}

injectGems();
