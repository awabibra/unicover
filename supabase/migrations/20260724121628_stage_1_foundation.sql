-- Stage 1: canonical, non-destructive Supabase foundation.
--
-- This migration intentionally contains no INSERT, UPDATE, or DELETE statements.
-- It is safe to apply to the existing production shape and can also create a
-- clean database from scratch.

create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public;

create or replace function private.is_supported_destination_country(country_name text)
returns boolean
language sql
immutable
strict
security invoker
set search_path = ''
as $$
  select lower(btrim(country_name)) = any (
    array[
      -- Europe
      'albania', 'andorra', 'austria', 'belarus', 'belgium',
      'bosnia and herzegovina', 'bulgaria', 'croatia', 'cyprus',
      'czech republic', 'czechia', 'denmark', 'estonia', 'finland',
      'france', 'germany', 'greece', 'holy see', 'hungary', 'iceland',
      'ireland', 'italy', 'kosovo', 'latvia', 'liechtenstein',
      'lithuania', 'luxembourg', 'malta', 'moldova', 'monaco',
      'montenegro', 'netherlands', 'north macedonia', 'norway', 'poland',
      'portugal', 'romania', 'russia', 'russian federation', 'san marino',
      'serbia', 'slovakia', 'slovenia', 'spain', 'sweden', 'switzerland',
      'turkey', 'türkiye', 'ukraine', 'united kingdom', 'uk',
      'vatican city',

      -- Asia
      'afghanistan', 'armenia', 'azerbaijan', 'bahrain', 'bangladesh',
      'bhutan', 'brunei', 'brunei darussalam', 'cambodia', 'china',
      'georgia', 'hong kong', 'india', 'indonesia', 'iran',
      'iran, islamic republic of', 'iraq', 'israel', 'japan', 'jordan',
      'kazakhstan', 'kuwait', 'kyrgyzstan', 'laos',
      'lao people''s democratic republic', 'lebanon', 'macao', 'macau',
      'malaysia', 'maldives', 'mongolia', 'myanmar', 'nepal',
      'north korea', 'oman', 'pakistan', 'palestine',
      'state of palestine', 'philippines', 'qatar', 'saudi arabia',
      'singapore', 'south korea', 'korea, republic of', 'sri lanka',
      'syria', 'syrian arab republic', 'taiwan', 'tajikistan', 'thailand',
      'timor-leste', 'turkmenistan', 'united arab emirates', 'uae',
      'uzbekistan', 'vietnam', 'viet nam', 'yemen',

      -- Africa
      'algeria', 'angola', 'benin', 'botswana', 'burkina faso',
      'burundi', 'cabo verde', 'cape verde', 'cameroon',
      'central african republic', 'chad', 'comoros',
      'democratic republic of the congo', 'congo, democratic republic of the',
      'republic of the congo', 'congo', 'côte d''ivoire', 'cote d''ivoire',
      'ivory coast', 'djibouti', 'egypt', 'equatorial guinea', 'eritrea',
      'eswatini', 'swaziland', 'ethiopia', 'gabon', 'gambia', 'ghana',
      'guinea', 'guinea-bissau', 'kenya', 'lesotho', 'liberia', 'libya',
      'madagascar', 'malawi', 'mali', 'mauritania', 'mauritius',
      'morocco', 'mozambique', 'namibia', 'niger', 'nigeria', 'rwanda',
      'sao tome and principe', 'são tomé and príncipe', 'senegal',
      'seychelles', 'sierra leone', 'somalia', 'south africa',
      'south sudan', 'sudan', 'tanzania', 'united republic of tanzania',
      'togo', 'tunisia', 'uganda', 'zambia', 'zimbabwe',

      -- Pacific / Oceania
      'australia', 'cook islands', 'fiji', 'kiribati',
      'marshall islands', 'micronesia', 'federated states of micronesia',
      'nauru', 'new zealand', 'niue', 'palau', 'papua new guinea',
      'samoa', 'solomon islands', 'tonga', 'tuvalu', 'vanuatu'
    ]::text[]
  );
$$;

revoke all on function private.is_supported_destination_country(text) from public;
grant usage on schema private to anon, authenticated, service_role;
grant execute on function private.is_supported_destination_country(text)
  to anon, authenticated, service_role;

create table if not exists public.universities (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  country text not null,
  city text not null,
  lat numeric,
  lng numeric,
  global_ranking integer default 9999,
  ecosystem text check (
    ecosystem in ('global_hub', 'traditional_crucible', 'emerging_frontier')
  ),
  image_url text,
  created_at timestamptz not null default timezone('utc'::text, now())
);

create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null
    references public.universities(id) on delete cascade,
  title text not null,
  degree_level text not null,
  duration_months integer,
  instruction_language text not null default 'English',
  core_disciplines text[] not null default '{}',
  accepted_curriculums text[] default '{}',
  min_alevel_points integer,
  requires_gmat_gre boolean default false,
  min_undergrad_gpa numeric(3,2),
  requires_research_proposal boolean default false,
  max_age_limit integer,
  target_intakes text[] default '{"September","Spring"}',
  created_at timestamptz not null default timezone('utc'::text, now()),
  tuition_domestic integer,
  tuition_international integer,
  admission_requirements jsonb default '{}'::jsonb
);

create table if not exists public.scholarships (
  id uuid primary key default gen_random_uuid(),
  program_id uuid references public.programs(id) on delete cascade,
  university_id uuid not null
    references public.universities(id) on delete cascade,
  name text not null,
  funding_type text not null check (
    funding_type in ('Fully Funded', 'Zero Tuition', 'Partial')
  ),
  monthly_stipend_eur integer default 0,
  eligible_citizenships text[] default '{"ALL"}',
  eligible_residencies text[] default '{"ALL"}',
  extracurricular_requirements text[] default '{}',
  created_at timestamptz not null default timezone('utc'::text, now())
);

create table if not exists public.user_profiles (
  id text primary key,
  degree_level text,
  has_university_credits boolean,
  citizenship text,
  residency text,
  target_intake text,
  age_bracket text,
  languages jsonb default '[]'::jsonb,
  will_learn_language boolean default false,
  formal_english_cert jsonb,
  core_discipline text,
  curriculum text,
  academic_score numeric(5,2),
  academic_grades text[],
  undergrad_region text,
  undergrad_grade text,
  standardized_test jsonb,
  baseline_gpa numeric(5,2),
  strongest_subjects text[] default '{}',
  target_regions text[] default '{}',
  max_annual_tuition integer,
  max_monthly_living integer,
  funding_need text check (
    funding_need in (
      'Fully Funded',
      'Zero Tuition',
      'Strict Budget',
      'Moderate Budget'
    )
  ),
  primary_objective text,
  extracurriculars text[] default '{}',
  dealbreakers text,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create table if not exists public.user_pipelines (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references public.user_profiles(id) on delete cascade,
  university_id uuid not null
    references public.universities(id) on delete cascade,
  created_at timestamptz default now(),
  unique (user_id, university_id)
);

create table if not exists public.university_profiles (
  university_id uuid primary key
    references public.universities(id) on delete cascade,
  overview_description text,
  history_background text,
  reputation_summary text,
  atmosphere text,
  student_life text,
  academics_summary text,
  career_outcomes text,
  known_for jsonb default '[]'::jsonb,
  pros jsonb default '[]'::jsonb,
  cons jsonb default '[]'::jsonb,
  student_sentiment_score numeric(3,1) check (
    student_sentiment_score >= 0 and student_sentiment_score <= 100
  ),
  student_quotes jsonb default '[]'::jsonb,
  cost_of_living_summary text,
  housing_affordability text,
  requirements_summary text,
  admissions_competitiveness text,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create table if not exists public.university_sources (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null
    references public.universities(id) on delete cascade,
  source_type text not null,
  url text,
  title text,
  confidence_score numeric(3,2),
  created_at timestamptz not null default timezone('utc'::text, now())
);

create table if not exists public.program_intelligence (
  program_id uuid primary key
    references public.programs(id) on delete cascade,
  known_for jsonb default '[]'::jsonb,
  career_prospects text,
  difficulty text,
  industry_links text,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

-- Remove the public RPC that still references columns deleted by the final shape.
drop function if exists public.match_unicover_programs(
  text,
  text,
  text,
  text,
  integer,
  text[],
  boolean,
  text,
  text,
  numeric,
  integer,
  integer,
  boolean,
  numeric,
  boolean,
  text
);

-- Replace the permissive historical degree checks. NOT VALID preserves legacy
-- live rows while rejecting new out-of-contract writes.
alter table public.programs
  drop constraint if exists programs_degree_level_check;
alter table public.programs
  drop constraint if exists programs_degree_level_bachelors_check;
alter table public.programs
  add constraint programs_degree_level_bachelors_check
  check (degree_level = 'Bachelor''s') not valid;

alter table public.user_profiles
  drop constraint if exists user_profiles_degree_level_check;
alter table public.user_profiles
  drop constraint if exists user_profiles_degree_level_bachelors_check;
alter table public.user_profiles
  add constraint user_profiles_degree_level_bachelors_check
  check (degree_level is null or degree_level = 'Bachelor''s') not valid;

alter table public.universities
  drop constraint if exists universities_supported_destination_check;
alter table public.universities
  add constraint universities_supported_destination_check
  check (private.is_supported_destination_country(country)) not valid;

-- A fresh or already-compliant database validates the checks. A production
-- database containing approved legacy rows keeps them NOT VALID and read-hidden.
do $$
begin
  if not exists (
    select 1
    from public.programs
    where degree_level <> 'Bachelor''s'
  ) then
    alter table public.programs
      validate constraint programs_degree_level_bachelors_check;
  end if;

  if not exists (
    select 1
    from public.user_profiles
    where degree_level is not null
      and degree_level <> 'Bachelor''s'
  ) then
    alter table public.user_profiles
      validate constraint user_profiles_degree_level_bachelors_check;
  end if;

  if not exists (
    select 1
    from public.universities
    where not private.is_supported_destination_country(country)
  ) then
    alter table public.universities
      validate constraint universities_supported_destination_check;
  end if;
end;
$$;

-- Repair the FK lost when the catalog tables were previously dropped CASCADE.
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.user_pipelines'::regclass
      and contype = 'f'
      and conkey = array[
        (
          select attnum
          from pg_attribute
          where attrelid = 'public.user_pipelines'::regclass
            and attname = 'university_id'
        )
      ]::smallint[]
  ) then
    alter table public.user_pipelines
      add constraint user_pipelines_university_id_fkey
      foreign key (university_id)
      references public.universities(id)
      on delete cascade
      not valid;
  end if;
end;
$$;

alter table public.user_pipelines
  validate constraint user_pipelines_university_id_fkey;

-- Index every non-primary-key foreign key used by joins or RLS.
create index if not exists programs_university_id_idx
  on public.programs (university_id);
create index if not exists scholarships_program_id_idx
  on public.scholarships (program_id);
create index if not exists scholarships_university_id_idx
  on public.scholarships (university_id);
create index if not exists university_sources_university_id_idx
  on public.university_sources (university_id);
create index if not exists user_pipelines_university_id_idx
  on public.user_pipelines (university_id);
create index if not exists programs_degree_level_university_id_idx
  on public.programs (degree_level, university_id);
create index if not exists universities_country_idx
  on public.universities (country);
create index if not exists idx_programs_admission_reqs
  on public.programs using gin (admission_requirements);

alter table public.universities enable row level security;
alter table public.programs enable row level security;
alter table public.scholarships enable row level security;
alter table public.university_profiles enable row level security;
alter table public.university_sources enable row level security;
alter table public.program_intelligence enable row level security;
alter table public.user_profiles enable row level security;
alter table public.user_pipelines enable row level security;

-- Remove every historical policy before installing one explicit access matrix.
do $$
declare
  policy_record record;
begin
  for policy_record in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = any (
        array[
          'universities',
          'programs',
          'scholarships',
          'university_profiles',
          'university_sources',
          'program_intelligence',
          'user_profiles',
          'user_pipelines'
        ]
      )
  loop
    execute format(
      'drop policy %I on %I.%I',
      policy_record.policyname,
      policy_record.schemaname,
      policy_record.tablename
    );
  end loop;
end;
$$;

create policy catalog_read_universities
on public.universities
for select
to anon, authenticated
using (private.is_supported_destination_country(country));

create policy catalog_read_programs
on public.programs
for select
to anon, authenticated
using (
  degree_level = 'Bachelor''s'
  and exists (
    select 1
    from public.universities
    where universities.id = programs.university_id
      and private.is_supported_destination_country(universities.country)
  )
);

create policy catalog_read_scholarships
on public.scholarships
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.universities
    where universities.id = scholarships.university_id
      and private.is_supported_destination_country(universities.country)
  )
  and (
    program_id is null
    or exists (
      select 1
      from public.programs
      where programs.id = scholarships.program_id
        and programs.degree_level = 'Bachelor''s'
    )
  )
);

create policy catalog_read_university_profiles
on public.university_profiles
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.universities
    where universities.id = university_profiles.university_id
      and private.is_supported_destination_country(universities.country)
  )
);

create policy catalog_read_university_sources
on public.university_sources
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.universities
    where universities.id = university_sources.university_id
      and private.is_supported_destination_country(universities.country)
  )
);

create policy catalog_read_program_intelligence
on public.program_intelligence
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.programs
    join public.universities
      on universities.id = programs.university_id
    where programs.id = program_intelligence.program_id
      and programs.degree_level = 'Bachelor''s'
      and private.is_supported_destination_country(universities.country)
  )
);

create policy user_profiles_select_own
on public.user_profiles
for select
to authenticated
using (id = (select auth.jwt() ->> 'sub'));

create policy user_profiles_insert_own
on public.user_profiles
for insert
to authenticated
with check (id = (select auth.jwt() ->> 'sub'));

create policy user_profiles_update_own
on public.user_profiles
for update
to authenticated
using (id = (select auth.jwt() ->> 'sub'))
with check (id = (select auth.jwt() ->> 'sub'));

create policy user_pipelines_select_own
on public.user_pipelines
for select
to authenticated
using (user_id = (select auth.jwt() ->> 'sub'));

create policy user_pipelines_insert_own
on public.user_pipelines
for insert
to authenticated
with check (
  user_id = (select auth.jwt() ->> 'sub')
  and exists (
    select 1
    from public.universities
    where universities.id = user_pipelines.university_id
      and private.is_supported_destination_country(universities.country)
  )
);

create policy user_pipelines_delete_own
on public.user_pipelines
for delete
to authenticated
using (user_id = (select auth.jwt() ->> 'sub'));

-- Grants are the Data API's object-level boundary; RLS is the row boundary.
revoke all on all tables in schema public
  from public, anon, authenticated, service_role;
revoke all on all sequences in schema public
  from public, anon, authenticated, service_role;
revoke all on all functions in schema public
  from public, anon, authenticated, service_role;

grant usage on schema public to anon, authenticated, service_role;

grant select on table
  public.universities,
  public.programs,
  public.scholarships,
  public.university_profiles,
  public.university_sources,
  public.program_intelligence
to anon, authenticated;

grant select, insert, update on table public.user_profiles
  to authenticated;
grant select, insert, delete on table public.user_pipelines
  to authenticated;

grant select, insert, update, delete on all tables in schema public
  to service_role;
grant usage, select on all sequences in schema public
  to service_role;

alter default privileges for role postgres in schema public
  revoke all on tables from public, anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke all on sequences from public, anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke execute on functions from public, anon, authenticated, service_role;
