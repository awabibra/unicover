CREATE TABLE IF NOT EXISTS universities (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug text unique not null,
    name text NOT NULL,
    country text NOT NULL,
    city text NOT NULL,
    lat numeric,
    lng numeric,
    global_ranking integer,
    ecosystem text check (ecosystem in ('global_hub', 'traditional_crucible', 'emerging_frontier')),
    image_url text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tier 2: Specific Educational Programs
CREATE TABLE IF NOT EXISTS programs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id uuid REFERENCES universities(id) ON DELETE CASCADE NOT NULL,
    title text NOT NULL,
    degree_level text NOT NULL CHECK (degree_level IN ('Bachelor''s', 'Master''s', 'PhD')),
    duration_months integer,
    tuition_per_year integer NOT NULL,
    
    -- Admission & Standardized Testing Filters
    accepted_curriculums text[] DEFAULT '{}', -- ['IB', 'A-Levels', 'US', 'National']
    min_gpa_us numeric(3,2),
    min_ib_score integer,
    min_percentage_score integer,
    requires_sat boolean DEFAULT false,
    requires_gre boolean DEFAULT false,
    requires_gmat boolean DEFAULT false,
    
    -- Language Requirements 
    min_ielts_score numeric(3,1),
    min_toefl_score integer,
    min_duolingo_score integer,
    instruction_language text NOT NULL DEFAULT 'English',
    has_foundation_year boolean DEFAULT false,
    core_disciplines text[] not null default '{}',
    
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tier 3: Scholarships & Funding Layer
CREATE TABLE IF NOT EXISTS scholarships (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id uuid REFERENCES programs(id) ON DELETE CASCADE, -- Can be null if institutional-wide
    university_id uuid REFERENCES universities(id) ON DELETE CASCADE NOT NULL,
    name text NOT NULL,
    funding_type text NOT NULL CHECK (funding_type IN ('Fully Funded', 'Zero Tuition', 'Partial')),
    monthly_stipend_eur integer DEFAULT 0,
    eligible_citizenships text[] DEFAULT '{"ALL"}', -- Array of ISO country codes or "ALL"
    eligible_residencies text[] DEFAULT '{"ALL"}',
    max_age_limit integer,
    extracurricular_requirements text[] DEFAULT '{}', -- ['Work Experience', 'Research']
    application_deadline date,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- User Profiles mapping 1:1 with Onboarding Store
CREATE TABLE IF NOT EXISTS user_profiles (
    id text PRIMARY KEY, -- Clerk User ID
    
    -- Step 1: Baseline Contexts
    degree_level text CHECK (degree_level IN ('Bachelor''s', 'Master''s', 'PhD')),
    has_university_credits boolean,
    citizenship text,
    residency text,
    target_intake text,
    age_bracket text,

    -- Step 2: Linguistic Stack
    languages jsonb DEFAULT '[]'::jsonb, 
    will_learn_language boolean DEFAULT false,
    formal_english_cert jsonb, -- Storing object { type, score }

    -- Step 3: Discipline
    core_discipline text,

    -- Step 4: Academic Foundation
    curriculum text,                 
    academic_score numeric(5,2),     
    academic_grades text[],          
    undergrad_region text,           
    undergrad_grade text,            
    standardized_test jsonb, -- Storing object { type, score }
    baseline_gpa numeric(5,2),
    strongest_subjects text[] DEFAULT '{}',

    -- Step 5-8: Preferences
    target_regions text[] DEFAULT '{}',
    max_annual_tuition integer,
    max_monthly_living integer,
    funding_need text CHECK (funding_need IN ('Fully Funded', 'Zero Tuition', 'Strict Budget', 'Moderate Budget')),
    primary_objective text,
    extracurriculars text[] DEFAULT '{}',
    dealbreakers text,

    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS user_pipelines (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references user_profiles(id) on delete cascade,
  university_id uuid not null references universities(id) on delete cascade,
  created_at timestamptz default now(),
  unique (user_id, university_id)
);

-- RLS setup
ALTER TABLE universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_pipelines ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public SELECT for anon and authenticated roles on universities" ON universities FOR SELECT USING (true);
CREATE POLICY "Public SELECT for anon and authenticated roles on programs" ON programs FOR SELECT USING (true);
CREATE POLICY "Public SELECT for anon and authenticated roles on scholarships" ON scholarships FOR SELECT USING (true);

-- User profiles access control using Clerk JWT id
CREATE POLICY "Select user_profiles" ON user_profiles FOR SELECT USING (id = (auth.jwt() ->> 'sub')::text);
CREATE POLICY "Insert user_profiles" ON user_profiles FOR INSERT WITH CHECK (id = (auth.jwt() ->> 'sub')::text);
CREATE POLICY "Update user_profiles" ON user_profiles FOR UPDATE USING (id = (auth.jwt() ->> 'sub')::text);

-- User pipelines access control
CREATE POLICY "Select user_pipelines" ON user_pipelines FOR SELECT USING (user_id = (auth.jwt() ->> 'sub')::text);
CREATE POLICY "Insert user_pipelines" ON user_pipelines FOR INSERT WITH CHECK (user_id = (auth.jwt() ->> 'sub')::text);
CREATE POLICY "Delete user_pipelines" ON user_pipelines FOR DELETE USING (user_id = (auth.jwt() ->> 'sub')::text);
