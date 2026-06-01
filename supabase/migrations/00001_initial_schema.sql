-- We use Clerk JWT authentication with Supabase.
-- auth.uid() is intentionally not used anywhere in this project.
-- All user identification is done via (auth.jwt() ->> 'sub')::text which contains the Clerk user ID.
-- Future developers must not replace this with auth.uid() or RLS will silently fail.

CREATE TABLE IF NOT EXISTS universities (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  city text not null,
  country text not null,
  lat numeric(9,6) not null,
  lng numeric(9,6) not null,
  image_url text,
  acceptance_rate numeric(5,2),
  annual_tuition_eur integer,
  ecosystem text not null check (ecosystem in (
    'global_hub',
    'traditional_crucible',
    'emerging_frontier'
  )),
  rigor text not null check (rigor in (
    'ruthless',
    'collaborative',
    'efficient'
  )),
  trajectory_founder smallint check (trajectory_founder between 1 and 10),
  trajectory_sovereign smallint check (trajectory_sovereign between 1 and 10),
  trajectory_institutional smallint check (trajectory_institutional between 1 and 10),
  trajectory_deep_tech smallint check (trajectory_deep_tech between 1 and 10),
  core_disciplines text[] not null default '{}',
  created_at timestamptz default now()
);

CREATE TABLE IF NOT EXISTS user_profiles (
  id text primary key,
  target_region text,
  target_field text,
  max_tuition integer,
  diploma_type text,
  grade_raw text,
  profile_type text,
  languages text[],
  career_goal text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

CREATE TABLE IF NOT EXISTS user_pipelines (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references user_profiles(id) on delete cascade,
  university_id uuid not null references universities(id) on delete cascade,
  created_at timestamptz default now(),
  unique (user_id, university_id)
);

CREATE INDEX IF NOT EXISTS idx_universities_ecosystem ON universities(ecosystem);
CREATE INDEX IF NOT EXISTS idx_universities_country ON universities(country);
CREATE INDEX IF NOT EXISTS idx_user_pipelines_user_id ON user_pipelines(user_id);
CREATE INDEX IF NOT EXISTS idx_user_pipelines_university_id ON user_pipelines(university_id);

ALTER TABLE universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_pipelines ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public SELECT for anon and authenticated roles" ON universities;
CREATE POLICY "Public SELECT for anon and authenticated roles" 
ON universities FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Select user_profiles" ON user_profiles;
CREATE POLICY "Select user_profiles" 
ON user_profiles FOR SELECT 
USING (id = (auth.jwt() ->> 'sub')::text);

DROP POLICY IF EXISTS "Insert user_profiles" ON user_profiles;
CREATE POLICY "Insert user_profiles" 
ON user_profiles FOR INSERT 
WITH CHECK (id = (auth.jwt() ->> 'sub')::text);

DROP POLICY IF EXISTS "Update user_profiles" ON user_profiles;
CREATE POLICY "Update user_profiles" 
ON user_profiles FOR UPDATE 
USING (id = (auth.jwt() ->> 'sub')::text);

DROP POLICY IF EXISTS "Select user_pipelines" ON user_pipelines;
CREATE POLICY "Select user_pipelines" 
ON user_pipelines FOR SELECT 
USING (user_id = (auth.jwt() ->> 'sub')::text);

DROP POLICY IF EXISTS "Insert user_pipelines" ON user_pipelines;
CREATE POLICY "Insert user_pipelines" 
ON user_pipelines FOR INSERT 
WITH CHECK (user_id = (auth.jwt() ->> 'sub')::text);

DROP POLICY IF EXISTS "Delete user_pipelines" ON user_pipelines;
CREATE POLICY "Delete user_pipelines" 
ON user_pipelines FOR DELETE 
USING (user_id = (auth.jwt() ->> 'sub')::text);
