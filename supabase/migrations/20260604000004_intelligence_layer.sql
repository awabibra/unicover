-- Migration: 20260604000004_intelligence_layer.sql

-- 1. Create university_profiles
CREATE TABLE IF NOT EXISTS university_profiles (
    university_id uuid PRIMARY KEY REFERENCES universities(id) ON DELETE CASCADE,
    overview_description text,
    history_background text,
    reputation_summary text,
    atmosphere text,
    student_life text,
    academics_summary text,
    career_outcomes text,
    known_for jsonb DEFAULT '[]'::jsonb,
    pros jsonb DEFAULT '[]'::jsonb,
    cons jsonb DEFAULT '[]'::jsonb,
    student_sentiment_score numeric(3,1) CHECK (student_sentiment_score >= 0 AND student_sentiment_score <= 100),
    student_quotes jsonb DEFAULT '[]'::jsonb,
    cost_of_living_summary text,
    housing_affordability text,
    requirements_summary text,
    admissions_competitiveness text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create university_sources
CREATE TABLE IF NOT EXISTS university_sources (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id uuid REFERENCES universities(id) ON DELETE CASCADE NOT NULL,
    source_type text NOT NULL,
    url text,
    title text,
    confidence_score numeric(3,2),
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Create program_intelligence
CREATE TABLE IF NOT EXISTS program_intelligence (
    program_id uuid PRIMARY KEY REFERENCES programs(id) ON DELETE CASCADE,
    known_for jsonb DEFAULT '[]'::jsonb,
    career_prospects text,
    difficulty text,
    industry_links text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Note: We are no longer adding rich text directly to universities table, 
-- but in migration 3 it was added. Let's drop those from universities to keep it clean.
ALTER TABLE universities
DROP COLUMN IF EXISTS overview_description,
DROP COLUMN IF EXISTS atmosphere,
DROP COLUMN IF EXISTS requirements_summary,
DROP COLUMN IF EXISTS known_for;

-- Set up RLS
ALTER TABLE university_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE university_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE program_intelligence ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public SELECT for anon and authenticated roles on university_profiles" ON university_profiles FOR SELECT USING (true);
CREATE POLICY "Public SELECT for anon and authenticated roles on university_sources" ON university_sources FOR SELECT USING (true);
CREATE POLICY "Public SELECT for anon and authenticated roles on program_intelligence" ON program_intelligence FOR SELECT USING (true);
