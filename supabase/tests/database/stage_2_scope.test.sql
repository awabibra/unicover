begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(39);

select is(
  (select count(*) from public.country_taxonomy),
  249::bigint,
  'taxonomy contains all 249 ISO alpha-2 assignments'
);

select ok(
  not exists (
    select 1
    from public.country_taxonomy
    where iso_alpha2 !~ '^[A-Z]{2}$'
      or iso_alpha3 !~ '^[A-Z]{3}$'
      or iso_numeric !~ '^[0-9]{3}$'
  ),
  'all canonical identifiers have valid ISO shapes'
);

select is(
  (
    select array_agg(iso_alpha2 order by iso_alpha2)
    from public.country_taxonomy
    where destination_region = 'Pacific'
      and destination_allowed
  ),
  array[
    'AU', 'FJ', 'FM', 'KI', 'MH', 'NR', 'NZ',
    'PG', 'PW', 'SB', 'TO', 'TV', 'VU', 'WS'
  ]::text[],
  'Pacific is exactly the approved 14 sovereign states'
);

select is(
  (
    select count(*)
    from public.country_taxonomy
    where destination_region = 'Pacific'
      and destination_allowed
  ),
  14::bigint,
  'Pacific allowlist has no extra territories'
);

select is(
  (select destination_region from public.country_taxonomy where iso_alpha2 = 'GB'),
  'Europe',
  'the United Kingdom maps to Europe'
);

select is(
  (select destination_region from public.country_taxonomy where iso_alpha2 = 'IE'),
  'Europe',
  'Ireland maps to Europe'
);

select is(
  (select destination_region from public.country_taxonomy where iso_alpha2 = 'RU'),
  'Europe',
  'Russia deliberately maps to Europe'
);

select is(
  (select destination_region from public.country_taxonomy where iso_alpha2 = 'TR'),
  'Asia',
  'Türkiye deliberately maps to Asia'
);

select is(
  (select destination_region from public.country_taxonomy where iso_alpha2 = 'CY'),
  'Asia',
  'Cyprus deliberately maps to Asia'
);

select ok(
  (
    select bool_and(destination_region = 'Asia')
    from public.country_taxonomy
    where iso_alpha2 = any (array['AM', 'AZ', 'GE', 'KZ'])
  ),
  'the Caucasus and Kazakhstan deliberately map to Asia'
);

select is(
  (select destination_region from public.country_taxonomy where iso_alpha2 = 'EG'),
  'Africa',
  'Egypt maps to Africa'
);

select ok(
  not (
    select destination_allowed
    from public.country_taxonomy
    where iso_alpha2 = 'CK'
  ),
  'Cook Islands are applicant-selectable but destination-excluded'
);

select ok(
  not (
    select destination_allowed
    from public.country_taxonomy
    where iso_alpha2 = 'NU'
  ),
  'Niue is applicant-selectable but destination-excluded'
);

select ok(
  not (
    select destination_allowed
    from public.country_taxonomy
    where iso_alpha2 = 'US'
  ),
  'United States is destination-excluded'
);

select is(
  (select destination_region from public.country_taxonomy where iso_alpha2 = 'TW'),
  'Asia',
  'Taiwan has the explicit canonical Asia mapping'
);

select ok(
  not exists (
    select 1
    from public.country_taxonomy
    where region = 'Americas'
      and destination_allowed
  ),
  'no Americas or Caribbean taxonomy row is destination-allowed'
);

select ok(
  exists (
    select 1
    from pg_constraint
    where conrelid = 'public.universities'::regclass
      and confrelid = 'public.country_taxonomy'::regclass
      and contype = 'f'
  ),
  'universities use a canonical country foreign key'
);

select is(
  (
    select count(*)
    from pg_constraint
    where conrelid = 'public.user_profiles'::regclass
      and confrelid = 'public.country_taxonomy'::regclass
      and contype = 'f'
  ),
  3::bigint,
  'applicant citizenship, residency, and diploma origin use canonical FKs'
);

select ok(
  (
    select count(*) = 6
    from information_schema.columns
    where table_schema = 'public'
      and (
        (table_name = 'universities'
          and column_name = any (
            array['is_active', 'archived_at', 'archive_reasons']
          ))
        or
        (table_name = 'programs'
          and column_name = any (
            array['is_active', 'archived_at', 'archive_reasons']
          ))
      )
  ),
  'universities and programs have reversible lifecycle metadata'
);

select ok(
  (
    select bool_and(relrowsecurity)
    from pg_class
    join pg_namespace on pg_namespace.oid = pg_class.relnamespace
    where pg_namespace.nspname = 'public'
      and pg_class.relname = any (
        array[
          'country_taxonomy',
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
  ),
  'RLS remains enabled on every Data API table'
);

select ok(
  (
    select
      count(*) >= 13
      and bool_and(
        roles <@ array['anon', 'authenticated']::name[]
      )
    from pg_policies
    where schemaname = 'public'
  ),
  'the explicit role-scoped policy matrix remains complete'
);

select ok(
  not exists (
    select 1
    from pg_proc
    join pg_namespace on pg_namespace.oid = pg_proc.pronamespace
    where pg_namespace.nspname = 'private'
      and pg_proc.proname = 'is_supported_destination_country'
  ),
  'the free-text destination classifier is absent'
);

select ok(
  not exists (
    select 1
    from pg_proc
    join pg_namespace on pg_namespace.oid = pg_proc.pronamespace
    where pg_namespace.nspname = 'public'
      and pg_proc.prosecdef
  ),
  'no security-definer function is exposed in public'
);

select ok(
  exists (
    select 1
    from pg_indexes
    where schemaname = 'public'
      and indexname = 'universities_active_country_code_idx'
      and indexdef like '%WHERE is_active%'
  ),
  'active destination lookup has a partial index'
);

select ok(
  exists (
    select 1
    from pg_indexes
    where schemaname = 'public'
      and indexname = 'programs_active_bachelor_university_id_idx'
      and indexdef like '%WHERE%'
      and indexdef like '%is_active%'
      and indexdef like '%degree_level%'
  ),
  'active Bachelor candidate lookup has a partial index'
);

insert into public.universities (
  id,
  slug,
  name,
  country,
  country_code,
  city,
  lat,
  lng,
  canonical_name,
  institution_type,
  official_website_url,
  last_verified_at
)
values (
  '00000000-0000-0000-0000-000000002101',
  'stage2-france',
  'Stage 2 France',
  'legacy-label-is-ignored',
  'FR',
  'Paris',
  48.8566,
  2.3522,
  'Stage 2 France',
  'public',
  'https://example.edu',
  statement_timestamp()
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
  '00000000-0000-0000-0000-000000002111',
  '00000000-0000-0000-0000-000000002101',
  'Stage 2 Bachelor',
  'Bachelor''s',
  'https://example.edu/bachelor',
  statement_timestamp()
);

insert into public.program_teaching_languages (
  program_id,
  language_tag,
  is_primary
)
values (
  '00000000-0000-0000-0000-000000002111',
  'fr',
  true
);

insert into public.program_subjects (
  program_id,
  subject_code,
  is_primary
)
values (
  '00000000-0000-0000-0000-000000002111',
  '06',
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
values
  (
    '00000000-0000-0000-0000-000000002131',
    'https://example.edu',
    'Stage 2 France',
    'institution',
    'university_identity',
    true,
    'verified',
    statement_timestamp()
  ),
  (
    '00000000-0000-0000-0000-000000002132',
    'https://example.edu/bachelor',
    'Stage 2 France',
    'institution',
    'program_identity',
    true,
    'verified',
    statement_timestamp()
  );

insert into public.catalog_evidence (
  source_id,
  claim_type,
  university_id,
  program_id,
  verified_at
)
values
  (
    '00000000-0000-0000-0000-000000002131',
    'university_identity',
    '00000000-0000-0000-0000-000000002101',
    null,
    statement_timestamp()
  ),
  (
    '00000000-0000-0000-0000-000000002132',
    'program_identity',
    null,
    '00000000-0000-0000-0000-000000002111',
    statement_timestamp()
  ),
  (
    '00000000-0000-0000-0000-000000002132',
    'subject_classification',
    null,
    '00000000-0000-0000-0000-000000002111',
    statement_timestamp()
  ),
  (
    '00000000-0000-0000-0000-000000002132',
    'teaching_language',
    null,
    '00000000-0000-0000-0000-000000002111',
    statement_timestamp()
  );

insert into public.catalog_verification_events (
  source_id,
  university_id,
  program_id,
  outcome,
  verifier_type,
  notes
)
values
  (
    '00000000-0000-0000-0000-000000002131',
    '00000000-0000-0000-0000-000000002101',
    null,
    'verified',
    'manual',
    'Stage 2 compatibility fixture'
  ),
  (
    '00000000-0000-0000-0000-000000002132',
    null,
    '00000000-0000-0000-0000-000000002111',
    'verified',
    'manual',
    'Stage 2 compatibility fixture'
  );

update public.universities
set catalog_status = 'verified'
where id = '00000000-0000-0000-0000-000000002101';

update public.programs
set catalog_status = 'discovery_only'
where id = '00000000-0000-0000-0000-000000002111';

set constraints all immediate;

insert into public.programs (
  id,
  university_id,
  title,
  degree_level,
  is_active,
  archived_at,
  archive_reasons
)
values (
  '00000000-0000-0000-0000-000000002112',
  '00000000-0000-0000-0000-000000002101',
  'Stage 2 Master',
  'Master''s',
  false,
  statement_timestamp(),
  array['unsupported_degree']
);

insert into public.universities (
  id,
  slug,
  name,
  country,
  country_code,
  city,
  is_active,
  archived_at,
  archive_reasons
)
values (
  '00000000-0000-0000-0000-000000002102',
  'stage2-us',
  'Stage 2 US',
  'United States',
  'US',
  'Boston',
  false,
  statement_timestamp(),
  array['excluded_destination']
);

insert into public.programs (
  id,
  university_id,
  title,
  degree_level,
  is_active,
  archived_at,
  archive_reasons
)
values (
  '00000000-0000-0000-0000-000000002113',
  '00000000-0000-0000-0000-000000002102',
  'Stage 2 Excluded Bachelor',
  'Bachelor''s',
  false,
  statement_timestamp(),
  array['excluded_destination']
);

insert into public.universities (
  id,
  slug,
  name,
  country,
  country_code,
  city
)
values (
  '00000000-0000-0000-0000-000000002103',
  'stage2-empty-japan',
  'Stage 2 Empty Japan',
  'Japan',
  'JP',
  'Tokyo'
);

select throws_matching(
  $$
    insert into public.universities (
      id,
      slug,
      name,
      country,
      country_code,
      city,
      catalog_status
    )
    values (
      '00000000-0000-0000-0000-000000002104',
      'stage2-active-canada',
      'Stage 2 Active Canada',
      'Canada',
      'CA',
      'Toronto',
      'verified'
    )
  $$,
  '.+',
  'an excluded university cannot be activated'
);

select throws_matching(
  $$
    insert into public.programs (
      id,
      university_id,
      title,
      degree_level,
      catalog_status
    )
    values (
      '00000000-0000-0000-0000-000000002114',
      '00000000-0000-0000-0000-000000002101',
      'Stage 2 Active Master',
      'Master''s',
      'verified_matchable'
    )
  $$,
  '.+',
  'a Master program cannot be activated'
);

select throws_matching(
  $$
    insert into public.programs (
      id,
      university_id,
      title,
      degree_level,
      catalog_status
    )
    values (
      '00000000-0000-0000-0000-000000002115',
      '00000000-0000-0000-0000-000000002102',
      'Stage 2 Active Excluded Bachelor',
      'Bachelor''s',
      'discovery_only'
    )
  $$,
  '.+',
  'a Bachelor program cannot be activated under an excluded parent'
);

insert into public.user_profiles (
  id,
  degree_level,
  citizenship_country_code,
  residency_country_code,
  diploma_country_code,
  target_regions
)
values (
  'clerk_stage2_user',
  'Bachelor''s',
  'US',
  'BR',
  'CA',
  array['Europe', 'Pacific']
);

select lives_ok(
  $$
    update public.user_profiles
    set diploma_country_code = 'MX'
    where id = 'clerk_stage2_user'
  $$,
  'applicant geography remains global'
);

select throws_matching(
  $$
    update public.user_profiles
    set target_regions = array['North America']
    where id = 'clerk_stage2_user'
  $$,
  '.+',
  'applicant destination regions cannot contain the Americas'
);

insert into public.user_pipelines (
  id,
  user_id,
  university_id
)
values
  (
    '00000000-0000-0000-0000-000000002121',
    'clerk_stage2_user',
    '00000000-0000-0000-0000-000000002101'
  ),
  (
    '00000000-0000-0000-0000-000000002122',
    'clerk_stage2_user',
    '00000000-0000-0000-0000-000000002102'
  );

set local role anon;

select is(
  (select count(*) from public.country_taxonomy),
  249::bigint,
  'anonymous applicant country selection remains global'
);

select is(
  (select count(*) from public.universities),
  1::bigint,
  'anonymous university reads exclude Americas and empty universities'
);

select is(
  (select count(*) from public.programs),
  1::bigint,
  'anonymous program reads expose only active Bachelors'
);

select ok(
  not exists (
    select 1
    from public.universities
    join public.country_taxonomy
      on country_taxonomy.iso_alpha2 = universities.country_code
    where not country_taxonomy.destination_allowed
  ),
  'direct anonymous queries cannot leak excluded destinations'
);

select ok(
  not exists (
    select 1
    from public.programs
    where degree_level <> 'Bachelor''s'
      or not is_active
  ),
  'direct anonymous queries cannot leak unsupported degrees'
);

select ok(
  not exists (
    select 1
    from public.universities
    where id = '00000000-0000-0000-0000-000000002103'
  ),
  'an allowed-country university without a Bachelor is not visible'
);

reset role;
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"clerk_stage2_user","role":"authenticated"}',
  true
);

select is(
  (select count(*) from public.user_profiles),
  1::bigint,
  'the Clerk subject sees its global applicant profile'
);

select is(
  (select count(*) from public.user_pipelines),
  1::bigint,
  'cached pipeline rows for excluded universities are hidden'
);

select is(
  (
    select university_id
    from public.user_pipelines
  ),
  '00000000-0000-0000-0000-000000002101'::uuid,
  'only the scoped pipeline destination is returned'
);

select * from finish();
rollback;
