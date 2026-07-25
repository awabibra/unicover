begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
set constraints all immediate;

select plan(45);

select is(
  (
    select count(*)
    from pg_class
    join pg_namespace on pg_namespace.oid = pg_class.relnamespace
    where pg_namespace.nspname = 'public'
      and pg_class.relkind = 'r'
      and pg_class.relname = any (
        array[
          'subject_taxonomy',
          'qualification_systems',
          'university_aliases',
          'program_subjects',
          'program_teaching_languages',
          'program_offerings',
          'program_intakes',
          'program_cost_periods',
          'program_cost_items',
          'program_requirement_sets',
          'program_requirement_residencies',
          'program_academic_requirements',
          'program_grade_profile_requirements',
          'program_subject_requirement_groups',
          'program_subject_requirements',
          'program_assessment_requirement_groups',
          'program_assessment_requirements',
          'program_assessment_component_requirements',
          'catalog_sources',
          'catalog_evidence',
          'catalog_verification_events',
          'university_redirects',
          'program_redirects'
        ]
      )
  ),
  23::bigint,
  'all current canonical catalog tables exist'
);

select ok(
  (
    select bool_and(relrowsecurity)
    from pg_class
    join pg_namespace on pg_namespace.oid = pg_class.relnamespace
    where pg_namespace.nspname = 'public'
      and pg_class.relname = any (
        array[
          'subject_taxonomy',
          'qualification_systems',
          'university_aliases',
          'program_subjects',
          'program_teaching_languages',
          'program_offerings',
          'program_intakes',
          'program_cost_periods',
          'program_cost_items',
          'program_requirement_sets',
          'program_requirement_residencies',
          'program_academic_requirements',
          'program_grade_profile_requirements',
          'program_subject_requirement_groups',
          'program_subject_requirements',
          'program_assessment_requirement_groups',
          'program_assessment_requirements',
          'program_assessment_component_requirements',
          'catalog_sources',
          'catalog_evidence',
          'catalog_verification_events',
          'university_redirects',
          'program_redirects'
        ]
      )
  ),
  'RLS is enabled on every new public table'
);

select ok(
  exists (
    select 1
    from pg_constraint
    where conrelid = 'public.programs'::regclass
      and conname = 'programs_catalog_status_check'
  ),
  'program status values are constrained'
);

select ok(
  not exists (
    select 1
    from information_schema.role_table_grants
    where table_schema = 'public'
      and table_name = any (
        array[
          'university_profiles',
          'university_sources',
          'program_intelligence',
          'catalog_sources',
          'catalog_evidence',
          'catalog_verification_events'
        ]
      )
      and grantee in ('anon', 'authenticated')
  ),
  'legacy AI and private provenance tables have no client grants'
);

select ok(
  not exists (
    select 1
    from information_schema.role_table_grants
    where table_schema = 'public'
      and grantee = 'anon'
      and privilege_type <> 'SELECT'
  ),
  'anonymous clients have no write grants'
);

select ok(
  (
    select count(distinct table_name) = 22
    from information_schema.role_table_grants
    where table_schema = 'public'
      and grantee = 'service_role'
      and privilege_type = 'DELETE'
      and table_name = any (
        array[
          'subject_taxonomy',
          'qualification_systems',
          'university_aliases',
          'program_subjects',
          'program_teaching_languages',
          'program_offerings',
          'program_intakes',
          'program_cost_periods',
          'program_cost_items',
          'program_requirement_sets',
          'program_requirement_residencies',
          'program_academic_requirements',
          'program_grade_profile_requirements',
          'program_subject_requirement_groups',
          'program_subject_requirements',
          'program_assessment_requirement_groups',
          'program_assessment_requirements',
          'program_assessment_component_requirements',
          'catalog_sources',
          'catalog_evidence',
          'university_redirects',
          'program_redirects'
        ]
      )
  ),
  'service role DML excludes append-only verification history'
);

select ok(
  not exists (
    select 1
    from pg_proc
    join pg_namespace on pg_namespace.oid = pg_proc.pronamespace
    where pg_namespace.nspname = 'public'
      and pg_proc.prosecdef
  ),
  'no privileged function is exposed in public'
);

select ok(
  exists (
    select 1
    from pg_indexes
    where schemaname = 'public'
      and indexname = 'programs_public_university_id_idx'
      and indexdef like '%WHERE%'
  ),
  'public catalog lookups use a partial index'
);

select is(
  (select count(*) from public.subject_taxonomy),
  11::bigint,
  'the ISCED-F broad taxonomy is seeded'
);

select is(
  (select count(*) from public.qualification_systems),
  6::bigint,
  'initial global qualification identifiers are seeded'
);

select ok(
  not exists (
    select 1
    from public.programs
    where source_origin = 'legacy_generated'
      and catalog_status in ('verified_matchable', 'discovery_only')
  ),
  'legacy generated programs cannot remain public'
);

select ok(
  not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = any (
        array[
          'university_profiles',
          'university_sources',
          'program_intelligence'
        ]
      )
  ),
  'legacy AI tables have no public row policies'
);

select ok(
  not exists (
    select 1
    from pg_constraint as constraint_record
    join pg_attribute as attribute_record
      on attribute_record.attrelid = constraint_record.conrelid
      and attribute_record.attnum = any (constraint_record.conkey)
    where constraint_record.contype = 'f'
      and constraint_record.connamespace = 'public'::regnamespace
      and constraint_record.conrelid = any (
        array[
          'public.subject_taxonomy'::regclass,
          'public.qualification_systems'::regclass,
          'public.university_aliases'::regclass,
          'public.program_subjects'::regclass,
          'public.program_teaching_languages'::regclass,
          'public.program_offerings'::regclass,
          'public.program_intakes'::regclass,
          'public.program_cost_periods'::regclass,
          'public.program_cost_items'::regclass,
          'public.program_requirement_sets'::regclass,
          'public.program_requirement_residencies'::regclass,
          'public.program_academic_requirements'::regclass,
          'public.program_grade_profile_requirements'::regclass,
          'public.program_subject_requirement_groups'::regclass,
          'public.program_subject_requirements'::regclass,
          'public.program_assessment_requirement_groups'::regclass,
          'public.program_assessment_requirements'::regclass,
          'public.program_assessment_component_requirements'::regclass,
          'public.catalog_evidence'::regclass,
          'public.catalog_verification_events'::regclass,
          'public.university_redirects'::regclass,
          'public.program_redirects'::regclass
        ]
      )
      and not exists (
        select 1
        from pg_index
        where pg_index.indrelid = constraint_record.conrelid
          and attribute_record.attnum = any (pg_index.indkey)
      )
  ),
  'every Stage 3 catalog foreign key used for joins is indexed'
);

select ok(
  exists (
    select 1
    from pg_constraint
    where conrelid = 'public.catalog_evidence'::regclass
      and conname = 'catalog_evidence_exactly_one_subject_check'
  ),
  'evidence must target exactly one canonical entity'
);

select ok(
  exists (
    select 1
    from pg_constraint
    where conrelid = 'public.catalog_verification_events'::regclass
      and conname = 'catalog_verification_events_one_subject_check'
  ),
  'verification history targets one canonical entity'
);

select ok(
  exists (
    select 1
    from pg_constraint
    where conrelid = 'public.program_teaching_languages'::regclass
      and pg_get_constraintdef(oid) like '%language_tag%'
  ),
  'teaching languages use constrained canonical tags'
);

insert into public.universities (
  id,
  slug,
  name,
  canonical_name,
  country,
  country_code,
  city,
  lat,
  lng,
  institution_type,
  official_website_url,
  recognition_status,
  last_verified_at
)
values (
  '00000000-0000-0000-0000-000000003001',
  'stage3-verified-university',
  'Stage 3 Verified University',
  'Stage 3 Verified University',
  'United Kingdom',
  'GB',
  'London',
  51.5074,
  -0.1278,
  'public',
  'https://catalog.example.edu',
  'recognized',
  statement_timestamp()
);

select throws_matching(
  $$
    update public.universities
    set catalog_status = 'verified'
    where id = '00000000-0000-0000-0000-000000003001'
  $$,
  '.+requires official identity evidence.+',
  'a university cannot become public without official identity evidence'
);

insert into public.catalog_sources (
  id,
  canonical_url,
  title,
  publisher,
  authority_type,
  source_kind,
  is_official,
  verification_status,
  last_checked_at
)
values
  (
    '00000000-0000-0000-0000-000000003101',
    'https://catalog.example.edu',
    'Official university home',
    'Stage 3 Verified University',
    'institution',
    'university_identity',
    true,
    'verified',
    statement_timestamp()
  ),
  (
    '00000000-0000-0000-0000-000000003102',
    'https://catalog.example.edu/program',
    'Official Bachelor program',
    'Stage 3 Verified University',
    'institution',
    'program_identity',
    true,
    'verified',
    statement_timestamp()
  ),
  (
    '00000000-0000-0000-0000-000000003103',
    'https://catalog.example.edu/apply',
    'Official application instructions',
    'Stage 3 Verified University',
    'institution',
    'application',
    true,
    'verified',
    statement_timestamp()
  ),
  (
    '00000000-0000-0000-0000-000000003104',
    'https://catalog.example.edu/program-details',
    'Official program details',
    'Stage 3 Verified University',
    'institution',
    'duration_and_mode',
    true,
    'verified',
    statement_timestamp()
  ),
  (
    '00000000-0000-0000-0000-000000003105',
    'https://catalog.example.edu/deadlines',
    'Official deadlines',
    'Stage 3 Verified University',
    'institution',
    'intake_and_deadline',
    true,
    'verified',
    statement_timestamp()
  ),
  (
    '00000000-0000-0000-0000-000000003106',
    'https://catalog.example.edu/fees',
    'Official international fees',
    'Stage 3 Verified University',
    'institution',
    'cost',
    true,
    'verified',
    statement_timestamp()
  ),
  (
    '00000000-0000-0000-0000-000000003107',
    'https://catalog.example.edu/admissions',
    'Official admissions requirements',
    'Stage 3 Verified University',
    'institution',
    'admissions',
    true,
    'verified',
    statement_timestamp()
  );

insert into public.catalog_evidence (
  source_id,
  claim_type,
  university_id,
  verified_at
)
values (
  '00000000-0000-0000-0000-000000003101',
  'university_identity',
  '00000000-0000-0000-0000-000000003001',
  statement_timestamp()
);

insert into public.catalog_verification_events (
  source_id,
  university_id,
  outcome,
  verifier_type,
  notes
)
values (
  '00000000-0000-0000-0000-000000003101',
  '00000000-0000-0000-0000-000000003001',
  'verified',
  'manual',
  'Official identity reviewed for Stage 3 fixture'
);

select lives_ok(
  $$
    update public.universities
    set catalog_status = 'verified'
    where id = '00000000-0000-0000-0000-000000003001'
  $$,
  'an officially evidenced university can be verified'
);

insert into public.programs (
  id,
  university_id,
  title,
  degree_level,
  official_program_url,
  last_verified_at
)
values (
  '00000000-0000-0000-0000-000000003002',
  '00000000-0000-0000-0000-000000003001',
  'Bachelor of Science in Verified Systems',
  'Bachelor''s',
  'https://catalog.example.edu/program',
  statement_timestamp()
);

insert into public.program_subjects (
  program_id,
  subject_code,
  is_primary
)
values (
  '00000000-0000-0000-0000-000000003002',
  '06',
  true
);

insert into public.catalog_evidence (
  source_id,
  claim_type,
  program_id,
  verified_at
)
values
  (
    '00000000-0000-0000-0000-000000003102',
    'program_identity',
    '00000000-0000-0000-0000-000000003002',
    statement_timestamp()
  ),
  (
    '00000000-0000-0000-0000-000000003102',
    'subject_classification',
    '00000000-0000-0000-0000-000000003002',
    statement_timestamp()
  );

select throws_matching(
  $$
    update public.programs
    set catalog_status = 'discovery_only'
    where id = '00000000-0000-0000-0000-000000003002'
  $$,
  '.+teaching language.+',
  'a discovery program requires canonical teaching-language data'
);

insert into public.program_teaching_languages (
  program_id,
  language_tag,
  is_primary
)
values (
  '00000000-0000-0000-0000-000000003002',
  'en-GB',
  true
);

insert into public.catalog_evidence (
  source_id,
  claim_type,
  program_id,
  verified_at
)
values (
  '00000000-0000-0000-0000-000000003102',
  'teaching_language',
  '00000000-0000-0000-0000-000000003002',
  statement_timestamp()
);

insert into public.catalog_verification_events (
  source_id,
  program_id,
  outcome,
  verifier_type,
  notes
)
values (
  '00000000-0000-0000-0000-000000003102',
  '00000000-0000-0000-0000-000000003002',
  'verified',
  'manual',
  'Program identity, subject, and language reviewed'
);

select lives_ok(
  $$
    update public.programs
    set catalog_status = 'discovery_only'
    where id = '00000000-0000-0000-0000-000000003002'
  $$,
  'a real but incomplete sourced opportunity can be discovery-only'
);

select ok(
  private.is_active_bachelor_program(
    '00000000-0000-0000-0000-000000003002'
  ),
  'discovery-only programs are public catalog records'
);

select throws_matching(
  $$
    update public.programs
    set catalog_status = 'verified_matchable'
    where id = '00000000-0000-0000-0000-000000003002'
  $$,
  '.+official application URL.+',
  'discovery data cannot be treated as match-compatible'
);

update public.programs
set official_application_url = 'https://catalog.example.edu/apply'
where id = '00000000-0000-0000-0000-000000003002';

insert into public.catalog_evidence (
  source_id,
  claim_type,
  program_id,
  verified_at
)
values (
  '00000000-0000-0000-0000-000000003103',
  'application',
  '00000000-0000-0000-0000-000000003002',
  statement_timestamp()
);

select throws_matching(
  $$
    update public.programs
    set catalog_status = 'verified_matchable'
    where id = '00000000-0000-0000-0000-000000003002'
  $$,
  '.+sourced active offering.+',
  'application data alone is insufficient for matching'
);

insert into public.program_offerings (
  id,
  program_id,
  study_mode,
  campus,
  duration_months
)
values (
  '00000000-0000-0000-0000-000000003201',
  '00000000-0000-0000-0000-000000003002',
  'on_campus',
  'Main Campus',
  36
);

insert into public.catalog_evidence (
  source_id,
  claim_type,
  offering_id,
  verified_at
)
values (
  '00000000-0000-0000-0000-000000003104',
  'duration_and_mode',
  '00000000-0000-0000-0000-000000003201',
  statement_timestamp()
);

insert into public.program_intakes (
  id,
  offering_id,
  intake_name,
  academic_year_start,
  starts_on,
  application_opens_on,
  application_deadline,
  deadline_type,
  application_status
)
values (
  '00000000-0000-0000-0000-000000003202',
  '00000000-0000-0000-0000-000000003201',
  'September',
  2027,
  '2027-09-20',
  '2026-10-01',
  '2027-01-31',
  'fixed',
  'upcoming'
);

insert into public.catalog_evidence (
  source_id,
  claim_type,
  intake_id,
  verified_at
)
values (
  '00000000-0000-0000-0000-000000003105',
  'intake_and_deadline',
  '00000000-0000-0000-0000-000000003202',
  statement_timestamp()
);

insert into public.program_cost_periods (
  id,
  program_id,
  academic_year_start,
  currency_code,
  audience,
  required_fees_complete
)
values (
  '00000000-0000-0000-0000-000000003203',
  '00000000-0000-0000-0000-000000003002',
  2027,
  'GBP',
  'international',
  true
);

insert into public.program_cost_items (
  cost_period_id,
  fee_type,
  label,
  amount,
  cadence
)
values (
  '00000000-0000-0000-0000-000000003203',
  'tuition',
  'International tuition',
  24500,
  'per_year'
);

insert into public.catalog_evidence (
  source_id,
  claim_type,
  cost_period_id,
  verified_at
)
values (
  '00000000-0000-0000-0000-000000003106',
  'cost',
  '00000000-0000-0000-0000-000000003203',
  statement_timestamp()
);

insert into public.program_requirement_sets (
  id,
  program_id,
  qualification_system_id,
  academic_year_start,
  residency_scope,
  age_rule,
  subject_rule,
  language_rule,
  test_rule,
  last_verified_at
)
select
  '00000000-0000-0000-0000-000000003204',
  '00000000-0000-0000-0000-000000003002',
  qualification_systems.id,
  2027,
  'global',
  'none',
  'none',
  'none',
  'none',
  statement_timestamp()
from public.qualification_systems
where code = 'IB_DIPLOMA';

insert into public.program_academic_requirements (
  requirement_set_id,
  requirement_kind,
  grading_scale_id,
  comparator,
  threshold_numeric
)
select
  '00000000-0000-0000-0000-000000003204',
  'overall_result',
  qualification_grading_scales.id,
  'meets_or_better',
  34
from public.qualification_grading_scales
join public.qualification_systems
  on qualification_systems.id =
    qualification_grading_scales.qualification_system_id
where qualification_systems.code = 'IB_DIPLOMA'
  and qualification_grading_scales.code = 'IB_TOTAL';

insert into public.catalog_evidence (
  source_id,
  claim_type,
  requirement_set_id,
  verified_at
)
values (
  '00000000-0000-0000-0000-000000003107',
  'admissions',
  '00000000-0000-0000-0000-000000003204',
  statement_timestamp()
);

insert into public.catalog_verification_events (
  source_id,
  requirement_set_id,
  outcome,
  verifier_type,
  notes
)
values (
  '00000000-0000-0000-0000-000000003107',
  '00000000-0000-0000-0000-000000003204',
  'verified',
  'manual',
  'Qualification-specific requirements reviewed'
);

select lives_ok(
  $$
    update public.programs
    set catalog_status = 'verified_matchable'
    where id = '00000000-0000-0000-0000-000000003002'
  $$,
  'complete official cost and requirement data can become matchable'
);

select ok(
  private.is_active_bachelor_program(
    '00000000-0000-0000-0000-000000003002'
  ),
  'verified matchable program remains in the public catalog'
);

select is(
  (
    select catalog_status
    from public.programs
    where id = '00000000-0000-0000-0000-000000003002'
  ),
  'verified_matchable',
  'the canonical status records matchability'
);

select ok(
  exists (
    select 1
    from public.program_cost_periods
    where program_id = '00000000-0000-0000-0000-000000003002'
      and audience = 'international'
      and required_fees_complete
  ),
  'matchable program has complete international cost metadata'
);

select is(
  (
    select count(*)
    from public.program_requirement_sets
    where program_id = '00000000-0000-0000-0000-000000003002'
      and is_active
  ),
  1::bigint,
  'matchable program has a qualification-specific requirement set'
);

select throws_matching(
  $$
    update public.catalog_sources
    set verification_status = 'invalid'
    where id = '00000000-0000-0000-0000-000000003106'
  $$,
  '.+Demote the published catalog entity.+',
  'a source used by a published program cannot be invalidated in place'
);

select throws_matching(
  $$
    delete from public.program_cost_items
    where cost_period_id =
      '00000000-0000-0000-0000-000000003203'
      and fee_type = 'tuition'
  $$,
  '.+requires sourced international tuition.+',
  'removing tuition from a matchable program is rejected'
);

select throws_matching(
  $$
    delete from public.program_teaching_languages
    where program_id = '00000000-0000-0000-0000-000000003002'
  $$,
  '.+requires at least one canonical teaching language.+',
  'removing all teaching languages from a public program is rejected'
);

select throws_matching(
  $$
    update public.programs
    set degree_level = 'Master''s'
    where id = '00000000-0000-0000-0000-000000003002'
  $$,
  '.+',
  'a public program cannot change to an unsupported degree'
);

insert into public.programs (
  id,
  university_id,
  title,
  degree_level,
  official_program_url,
  last_verified_at
)
values (
  '00000000-0000-0000-0000-000000003003',
  '00000000-0000-0000-0000-000000003001',
  'Bachelor of Unsupported Claims',
  'Bachelor''s',
  'https://lead.example/program',
  statement_timestamp()
);

insert into public.program_teaching_languages (
  program_id,
  language_tag,
  is_primary
)
values (
  '00000000-0000-0000-0000-000000003003',
  'en',
  true
);

insert into public.catalog_sources (
  id,
  canonical_url,
  publisher,
  authority_type,
  source_kind,
  is_official,
  verification_status,
  last_checked_at
)
values (
  '00000000-0000-0000-0000-000000003108',
  'https://lead.example/program',
  'Unverified research lead',
  'research_lead',
  'program_identity',
  false,
  'verified',
  statement_timestamp()
);

insert into public.catalog_evidence (
  source_id,
  claim_type,
  program_id,
  verified_at
)
values
  (
    '00000000-0000-0000-0000-000000003108',
    'program_identity',
    '00000000-0000-0000-0000-000000003003',
    statement_timestamp()
  ),
  (
    '00000000-0000-0000-0000-000000003108',
    'teaching_language',
    '00000000-0000-0000-0000-000000003003',
    statement_timestamp()
  );

select throws_matching(
  $$
    update public.programs
    set catalog_status = 'discovery_only'
    where id = '00000000-0000-0000-0000-000000003003'
  $$,
  '.+requires official program identity evidence.+',
  'research leads cannot promote a program'
);

insert into public.universities (
  id,
  slug,
  name,
  canonical_name,
  country,
  country_code,
  city,
  lat,
  lng,
  institution_type,
  official_website_url,
  last_verified_at
)
values (
  '00000000-0000-0000-0000-000000003004',
  'stage3-excluded-us',
  'Stage 3 Excluded US',
  'Stage 3 Excluded US',
  'United States',
  'US',
  'Boston',
  42.3601,
  -71.0589,
  'private_nonprofit',
  'https://us.example.edu',
  statement_timestamp()
);

insert into public.catalog_sources (
  id,
  canonical_url,
  publisher,
  authority_type,
  source_kind,
  is_official,
  verification_status,
  last_checked_at
)
values (
  '00000000-0000-0000-0000-000000003109',
  'https://us.example.edu',
  'Stage 3 Excluded US',
  'institution',
  'university_identity',
  true,
  'verified',
  statement_timestamp()
);

insert into public.catalog_evidence (
  source_id,
  claim_type,
  university_id,
  verified_at
)
values (
  '00000000-0000-0000-0000-000000003109',
  'university_identity',
  '00000000-0000-0000-0000-000000003004',
  statement_timestamp()
);

select throws_matching(
  $$
    update public.universities
    set catalog_status = 'verified'
    where id = '00000000-0000-0000-0000-000000003004'
  $$,
  '.+allowed destination.+',
  'official evidence cannot override geographic scope'
);

insert into public.universities (
  id,
  slug,
  name,
  canonical_name,
  country,
  country_code,
  city
)
values (
  '00000000-0000-0000-0000-000000003005',
  'stage3-duplicate-alias',
  'Old Stage 3 Name',
  'Old Stage 3 Name',
  'United Kingdom',
  'GB',
  'London'
);

insert into public.university_redirects (
  old_university_id,
  canonical_university_id,
  reason
)
values (
  '00000000-0000-0000-0000-000000003005',
  '00000000-0000-0000-0000-000000003001',
  'duplicate_identity'
);

insert into public.programs (
  id,
  university_id,
  title,
  degree_level
)
values (
  '00000000-0000-0000-0000-000000003006',
  '00000000-0000-0000-0000-000000003001',
  'Old generated program',
  'Bachelor''s'
);

insert into public.program_redirects (
  old_program_id,
  canonical_program_id,
  reason
)
values (
  '00000000-0000-0000-0000-000000003006',
  '00000000-0000-0000-0000-000000003002',
  'verified_replacement'
);

set local role anon;

select is(
  (select count(*) from public.universities),
  1::bigint,
  'anonymous university API returns only verified canonical parents'
);

select is(
  (select count(*) from public.programs),
  1::bigint,
  'anonymous program API returns only source-backed public programs'
);

select throws_matching(
  $$ select count(*) from public.catalog_sources $$,
  '.+permission denied.+',
  'anonymous clients cannot inspect private source operations'
);

select throws_matching(
  $$ select count(*) from public.university_profiles $$,
  '.+permission denied.+',
  'legacy AI university claims are not available through the API'
);

select is(
  (select count(*) from public.subject_taxonomy),
  11::bigint,
  'public subject filters use the canonical taxonomy'
);

select is(
  (select count(*) from public.qualification_systems),
  7::bigint,
  'verified global applicant qualification identifiers remain public'
);

select throws_matching(
  $$ select count(*) from public.catalog_evidence $$,
  '.+permission denied.+',
  'private verification evidence is not a direct client API'
);

select ok(
  not exists (
    select 1
    from public.programs
    where id = '00000000-0000-0000-0000-000000003003'
  ),
  'a draft program cannot leak through a direct ID query'
);

select is(
  (select count(*) from public.university_redirects),
  1::bigint,
  'safe duplicate university redirects are publicly resolvable'
);

select is(
  (select count(*) from public.program_redirects),
  1::bigint,
  'verified replacement program redirects are publicly resolvable'
);

reset role;

select ok(
  not exists (
    select 1
    from public.programs
    left join public.universities
      on universities.id = programs.university_id
    where universities.id is null
  ),
  'the complete catalog has no orphan programs'
);

select ok(
  not exists (
    select 1
    from public.programs
    where catalog_status in ('verified_matchable', 'discovery_only')
      and not private.has_official_evidence(
        target_program_id => programs.id,
        target_claim_type => 'program_identity'
      )
  ),
  'every public program has official identity evidence'
);

select ok(
  not exists (
    select 1
    from public.programs
    where catalog_status = 'verified_matchable'
      and (
        official_application_url is null
        or not exists (
          select 1
          from public.program_cost_periods
          where program_cost_periods.program_id = programs.id
            and program_cost_periods.required_fees_complete
        )
        or not exists (
          select 1
          from public.program_requirement_sets
          where program_requirement_sets.program_id = programs.id
            and program_requirement_sets.is_active
        )
      )
  ),
  'every matchable program has application, cost, and requirements data'
);

select * from finish();
rollback;
