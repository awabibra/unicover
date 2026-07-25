-- Stage 3: trustworthy, source-backed Bachelor catalog.
--
-- This migration deliberately archives the legacy generated program corpus
-- instead of deleting it. No legacy catalog row is promoted automatically.
-- A university/program must be inserted as draft, supplied with official
-- evidence, and then promoted in a later statement so the database can verify
-- the complete publication contract.

-- ---------------------------------------------------------------------------
-- Canonical lifecycle and identity fields
-- ---------------------------------------------------------------------------

alter table public.universities
  add column catalog_status text not null default 'draft',
  add column canonical_name text,
  add column institution_type text,
  add column official_website_url text,
  add column recognition_status text,
  add column last_verified_at timestamptz,
  add column source_origin text not null default 'legacy_generated';

alter table public.universities
  add constraint universities_catalog_status_check check (
    catalog_status in ('draft', 'verified', 'archived')
  ),
  add constraint universities_institution_type_check check (
    institution_type is null
    or institution_type in (
      'public',
      'private_nonprofit',
      'private_for_profit',
      'public_private',
      'other'
    )
  ),
  add constraint universities_recognition_status_check check (
    recognition_status is null
    or recognition_status in (
      'recognized',
      'provisionally_recognized',
      'not_found',
      'not_applicable'
    )
  ),
  add constraint universities_official_website_url_check check (
    official_website_url is null
    or official_website_url ~* '^https?://[^[:space:]]+$'
  ),
  add constraint universities_latitude_check check (
    lat is null or lat between -90 and 90
  ),
  add constraint universities_longitude_check check (
    lng is null or lng between -180 and 180
  );

alter table public.programs
  add column catalog_status text not null default 'draft',
  add column official_program_url text,
  add column official_application_url text,
  add column last_verified_at timestamptz,
  add column source_origin text not null default 'legacy_generated';

alter table public.programs
  add constraint programs_catalog_status_check check (
    catalog_status in (
      'verified_matchable',
      'discovery_only',
      'draft',
      'archived'
    )
  ),
  add constraint programs_official_program_url_check check (
    official_program_url is null
    or official_program_url ~* '^https?://[^[:space:]]+$'
  ),
  add constraint programs_official_application_url_check check (
    official_application_url is null
    or official_application_url ~* '^https?://[^[:space:]]+$'
  );

-- Preserve every legacy row but remove all generated claims from the public
-- catalog. Stage 2 has already classified degree/geographic scope; Stage 3
-- applies the stronger official-evidence boundary.
update public.programs
set
  catalog_status = 'archived',
  is_active = false,
  archived_at = coalesce(archived_at, statement_timestamp()),
  archive_reasons = case
    when 'unverified_generated_catalog' = any (archive_reasons)
      then archive_reasons
    else array_append(archive_reasons, 'unverified_generated_catalog')
  end,
  source_origin = 'legacy_generated';

update public.universities
set
  catalog_status = case
    when is_active then 'draft'
    else 'archived'
  end,
  is_active = false,
  archived_at = coalesce(archived_at, statement_timestamp()),
  archive_reasons = case
    when is_active
      and not ('no_verified_program' = any (archive_reasons))
      then array_append(archive_reasons, 'no_verified_program')
    when cardinality(archive_reasons) = 0
      then array['legacy_catalog_archived']
    else archive_reasons
  end,
  source_origin = 'legacy_generated';

alter table public.universities
  add constraint universities_catalog_activity_check check (
    (catalog_status = 'verified' and is_active)
    or (catalog_status <> 'verified' and not is_active)
  );

alter table public.programs
  add constraint programs_catalog_activity_check check (
    (
      catalog_status in ('verified_matchable', 'discovery_only')
      and is_active
    )
    or (
      catalog_status in ('draft', 'archived')
      and not is_active
    )
  );

alter table public.universities
  alter column source_origin set default 'manual';
alter table public.programs
  alter column source_origin set default 'manual';

-- ---------------------------------------------------------------------------
-- Taxonomies, aliases, offerings, costs, and structured requirements
-- ---------------------------------------------------------------------------

create table public.subject_taxonomy (
  code text primary key
    check (code ~ '^[0-9]{2,4}$'),
  name text not null,
  level text not null
    check (level in ('broad', 'narrow', 'detailed')),
  parent_code text references public.subject_taxonomy(code)
    on update cascade on delete restrict,
  source_url text not null,
  unique (parent_code, name)
);

comment on table public.subject_taxonomy is
  'UNESCO ISCED-F 2013 hierarchy. Detailed codes may be added only from the official classification.';

insert into public.subject_taxonomy (
  code,
  name,
  level,
  parent_code,
  source_url
)
values
  ('00', 'Generic programmes and qualifications', 'broad', null, 'https://uis.unesco.org/en/files/isced-fields-education-and-training-2013-en-pdf'),
  ('01', 'Education', 'broad', null, 'https://uis.unesco.org/en/files/isced-fields-education-and-training-2013-en-pdf'),
  ('02', 'Arts and humanities', 'broad', null, 'https://uis.unesco.org/en/files/isced-fields-education-and-training-2013-en-pdf'),
  ('03', 'Social sciences, journalism and information', 'broad', null, 'https://uis.unesco.org/en/files/isced-fields-education-and-training-2013-en-pdf'),
  ('04', 'Business, administration and law', 'broad', null, 'https://uis.unesco.org/en/files/isced-fields-education-and-training-2013-en-pdf'),
  ('05', 'Natural sciences, mathematics and statistics', 'broad', null, 'https://uis.unesco.org/en/files/isced-fields-education-and-training-2013-en-pdf'),
  ('06', 'Information and Communication Technologies', 'broad', null, 'https://uis.unesco.org/en/files/isced-fields-education-and-training-2013-en-pdf'),
  ('07', 'Engineering, manufacturing and construction', 'broad', null, 'https://uis.unesco.org/en/files/isced-fields-education-and-training-2013-en-pdf'),
  ('08', 'Agriculture, forestry, fisheries and veterinary', 'broad', null, 'https://uis.unesco.org/en/files/isced-fields-education-and-training-2013-en-pdf'),
  ('09', 'Health and welfare', 'broad', null, 'https://uis.unesco.org/en/files/isced-fields-education-and-training-2013-en-pdf'),
  ('10', 'Services', 'broad', null, 'https://uis.unesco.org/en/files/isced-fields-education-and-training-2013-en-pdf')
on conflict (code) do update
set
  name = excluded.name,
  level = excluded.level,
  parent_code = excluded.parent_code,
  source_url = excluded.source_url;

create table public.qualification_systems (
  id uuid primary key default gen_random_uuid(),
  code text not null unique
    check (code ~ '^[A-Z0-9][A-Z0-9_-]{1,31}$'),
  name text not null,
  diploma_country_code text references public.country_taxonomy(iso_alpha2)
    on update cascade on delete restrict,
  is_global boolean not null default false,
  is_active boolean not null default true,
  source_url text,
  constraint qualification_systems_scope_check check (
    (is_global and diploma_country_code is null)
    or not is_global
  )
);

insert into public.qualification_systems (
  code,
  name,
  diploma_country_code,
  is_global,
  source_url
)
values
  ('IB_DIPLOMA', 'International Baccalaureate Diploma', null, true, 'https://www.ibo.org/programmes/diploma-programme/'),
  ('GB_A_LEVELS', 'British A Levels', 'GB', false, 'https://www.gov.uk/a-levels'),
  ('US_HIGH_SCHOOL', 'United States High School Diploma', 'US', false, 'https://www.ed.gov/'),
  ('DE_ABITUR', 'German Abitur', 'DE', false, 'https://www.kmk.org/'),
  ('FR_BACCALAUREAT', 'French Baccalauréat', 'FR', false, 'https://www.education.gouv.fr/'),
  ('NATIONAL_OTHER', 'Other national secondary qualification', null, true, null)
on conflict (code) do update
set
  name = excluded.name,
  diploma_country_code = excluded.diploma_country_code,
  is_global = excluded.is_global,
  source_url = excluded.source_url;

create table public.university_aliases (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null
    references public.universities(id) on delete cascade,
  alias text not null,
  normalized_alias text generated always as (
    lower(regexp_replace(btrim(alias), '[^[:alnum:]]+', '', 'g'))
  ) stored,
  language_tag text
    check (
      language_tag is null
      or language_tag ~ '^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$'
    ),
  is_official boolean not null default false,
  unique (university_id, normalized_alias)
);

create table public.program_subjects (
  program_id uuid not null
    references public.programs(id) on delete cascade,
  subject_code text not null
    references public.subject_taxonomy(code) on delete restrict,
  is_primary boolean not null default false,
  primary key (program_id, subject_code)
);

create unique index program_subjects_one_primary_idx
  on public.program_subjects (program_id)
  where is_primary;

create table public.program_teaching_languages (
  program_id uuid not null
    references public.programs(id) on delete cascade,
  language_tag text not null
    check (language_tag ~ '^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$'),
  is_primary boolean not null default false,
  primary key (program_id, language_tag)
);

create unique index program_teaching_languages_one_primary_idx
  on public.program_teaching_languages (program_id)
  where is_primary;

create table public.program_offerings (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null
    references public.programs(id) on delete cascade,
  study_mode text not null
    check (study_mode in ('on_campus', 'hybrid', 'online')),
  campus text,
  duration_months integer not null
    check (duration_months > 0 and duration_months <= 120),
  is_active boolean not null default true,
  constraint program_offerings_campus_check check (
    study_mode = 'online'
    or (campus is not null and btrim(campus) <> '')
  )
);

create table public.program_intakes (
  id uuid primary key default gen_random_uuid(),
  offering_id uuid not null
    references public.program_offerings(id) on delete cascade,
  intake_name text not null,
  academic_year_start smallint not null
    check (academic_year_start between 2000 and 2200),
  starts_on date,
  application_opens_on date,
  application_deadline date,
  deadline_type text not null
    check (deadline_type in ('fixed', 'rolling', 'not_published')),
  application_status text not null
    check (
      application_status in ('upcoming', 'open', 'rolling', 'closed')
    ),
  is_active boolean not null default true,
  constraint program_intakes_dates_check check (
    application_opens_on is null
    or application_deadline is null
    or application_opens_on <= application_deadline
  ),
  constraint program_intakes_fixed_deadline_check check (
    deadline_type <> 'fixed'
    or application_deadline is not null
  ),
  unique (offering_id, intake_name, academic_year_start)
);

create table public.program_cost_periods (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null
    references public.programs(id) on delete cascade,
  academic_year_start smallint not null
    check (academic_year_start between 2000 and 2200),
  currency_code text not null
    check (currency_code ~ '^[A-Z]{3}$'),
  audience text not null default 'international'
    check (audience in ('international', 'domestic')),
  required_fees_complete boolean not null default false,
  is_current boolean not null default true,
  unique (program_id, academic_year_start, currency_code, audience)
);

create table public.program_cost_items (
  id uuid primary key default gen_random_uuid(),
  cost_period_id uuid not null
    references public.program_cost_periods(id) on delete cascade,
  fee_type text not null
    check (
      fee_type in (
        'tuition',
        'application',
        'registration',
        'student_services',
        'laboratory',
        'insurance',
        'other_required'
      )
    ),
  label text not null,
  amount numeric(14,2) not null check (amount >= 0),
  cadence text not null
    check (
      cadence in (
        'one_time',
        'per_year',
        'per_semester',
        'per_credit',
        'total_program'
      )
    ),
  is_required boolean not null default true
);

create unique index program_cost_items_one_tuition_idx
  on public.program_cost_items (cost_period_id)
  where fee_type = 'tuition';

create table public.program_requirement_sets (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null
    references public.programs(id) on delete cascade,
  qualification_system_id uuid not null
    references public.qualification_systems(id) on delete restrict,
  diploma_country_code text
    references public.country_taxonomy(iso_alpha2)
    on update cascade on delete restrict,
  academic_year_start smallint not null
    check (academic_year_start between 2000 and 2200),
  residency_scope text not null
    check (residency_scope in ('global', 'restricted')),
  age_rule text not null
    check (age_rule in ('none', 'restricted')),
  minimum_age smallint,
  maximum_age smallint,
  subject_rule text not null
    check (subject_rule in ('none', 'specified')),
  language_rule text not null
    check (language_rule in ('none', 'specified')),
  test_rule text not null
    check (test_rule in ('none', 'specified')),
  is_active boolean not null default true,
  last_verified_at timestamptz not null,
  constraint program_requirement_sets_age_check check (
    (
      age_rule = 'none'
      and minimum_age is null
      and maximum_age is null
    )
    or (
      age_rule = 'restricted'
      and (minimum_age is not null or maximum_age is not null)
      and coalesce(minimum_age, 0) <= coalesce(maximum_age, 32767)
    )
  ),
  constraint program_requirement_sets_identity_key
  unique nulls not distinct (
    program_id,
    qualification_system_id,
    diploma_country_code,
    academic_year_start
  )
);

create table public.program_requirement_residencies (
  requirement_set_id uuid not null
    references public.program_requirement_sets(id) on delete cascade,
  country_code text not null
    references public.country_taxonomy(iso_alpha2)
    on update cascade on delete restrict,
  eligibility text not null
    check (eligibility in ('eligible', 'ineligible')),
  primary key (requirement_set_id, country_code)
);

create table public.program_academic_requirements (
  id uuid primary key default gen_random_uuid(),
  requirement_set_id uuid not null
    references public.program_requirement_sets(id) on delete cascade,
  credential_name text not null,
  metric text not null
    check (
      metric in ('grade', 'gpa', 'points', 'percentage', 'pass', 'other')
    ),
  comparator text not null
    check (comparator in ('gte', 'gt', 'eq', 'pass', 'described')),
  threshold numeric(8,3),
  scale_max numeric(8,3),
  requirement_text text,
  constraint program_academic_requirements_threshold_check check (
    (
      comparator in ('pass', 'described')
      and threshold is null
    )
    or (
      comparator in ('gte', 'gt', 'eq')
      and threshold is not null
    )
  )
);

create table public.program_subject_requirements (
  id uuid primary key default gen_random_uuid(),
  requirement_set_id uuid not null
    references public.program_requirement_sets(id) on delete cascade,
  subject_name text not null,
  minimum_grade text,
  is_required boolean not null default true
);

create table public.program_language_requirements (
  id uuid primary key default gen_random_uuid(),
  requirement_set_id uuid not null
    references public.program_requirement_sets(id) on delete cascade,
  language_tag text not null
    check (language_tag ~ '^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$'),
  test_code text not null,
  minimum_overall numeric(8,3),
  component_scores jsonb not null default '{}'::jsonb,
  exemption_text text,
  check (
    minimum_overall is not null
    or (exemption_text is not null and btrim(exemption_text) <> '')
  )
);

create table public.program_test_requirements (
  id uuid primary key default gen_random_uuid(),
  requirement_set_id uuid not null
    references public.program_requirement_sets(id) on delete cascade,
  test_code text not null,
  requirement_status text not null
    check (requirement_status in ('required', 'optional', 'not_required')),
  minimum_score numeric(8,3),
  check (
    requirement_status <> 'required'
    or minimum_score is not null
  )
);

-- ---------------------------------------------------------------------------
-- Source evidence, verification history, and reversible redirects
-- ---------------------------------------------------------------------------

create table public.catalog_sources (
  id uuid primary key default gen_random_uuid(),
  canonical_url text not null unique
    check (canonical_url ~* '^https?://[^[:space:]]+$'),
  title text,
  publisher text not null,
  authority_type text not null
    check (
      authority_type in (
        'institution',
        'government',
        'accreditor',
        'official_application_platform',
        'research_lead'
      )
    ),
  source_kind text not null
    check (
      source_kind in (
        'university_identity',
        'recognition',
        'program_identity',
        'subject_classification',
        'application',
        'teaching_language',
        'duration_and_mode',
        'intake_and_deadline',
        'cost',
        'admissions',
        'other'
      )
    ),
  is_official boolean not null,
  verification_status text not null default 'pending'
    check (
      verification_status in ('pending', 'verified', 'invalid', 'archived')
    ),
  retrieved_at timestamptz not null default now(),
  last_checked_at timestamptz,
  content_hash text,
  check (
    not is_official
    or authority_type in (
      'institution',
      'government',
      'accreditor',
      'official_application_platform'
    )
  ),
  constraint catalog_sources_verified_check check (
    verification_status <> 'verified'
    or last_checked_at is not null
  )
);

create table public.catalog_evidence (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null
    references public.catalog_sources(id) on delete restrict,
  claim_type text not null
    check (
      claim_type in (
        'university_identity',
        'recognition',
        'program_identity',
        'subject_classification',
        'application',
        'teaching_language',
        'duration_and_mode',
        'intake_and_deadline',
        'cost',
        'admissions'
      )
    ),
  university_id uuid references public.universities(id) on delete cascade,
  program_id uuid references public.programs(id) on delete cascade,
  offering_id uuid references public.program_offerings(id) on delete cascade,
  intake_id uuid references public.program_intakes(id) on delete cascade,
  cost_period_id uuid
    references public.program_cost_periods(id) on delete cascade,
  requirement_set_id uuid
    references public.program_requirement_sets(id) on delete cascade,
  evidence_locator text,
  verified_at timestamptz not null,
  constraint catalog_evidence_exactly_one_subject_check check (
    num_nonnulls(
      university_id,
      program_id,
      offering_id,
      intake_id,
      cost_period_id,
      requirement_set_id
    ) = 1
  ),
  constraint catalog_evidence_claim_key
  unique nulls not distinct (
    source_id,
    claim_type,
    university_id,
    program_id,
    offering_id,
    intake_id,
    cost_period_id,
    requirement_set_id
  )
);

create table public.catalog_verification_events (
  id uuid primary key default gen_random_uuid(),
  source_id uuid references public.catalog_sources(id) on delete restrict,
  university_id uuid references public.universities(id) on delete cascade,
  program_id uuid references public.programs(id) on delete cascade,
  requirement_set_id uuid
    references public.program_requirement_sets(id) on delete cascade,
  outcome text not null
    check (
      outcome in ('verified', 'rejected', 'needs_review', 'expired')
    ),
  verifier_type text not null
    check (verifier_type in ('manual', 'structured_import')),
  notes text,
  verified_at timestamptz not null default now(),
  constraint catalog_verification_events_one_subject_check check (
    num_nonnulls(university_id, program_id, requirement_set_id) = 1
  )
);

create table public.university_redirects (
  old_university_id uuid primary key
    references public.universities(id) on delete cascade,
  canonical_university_id uuid not null
    references public.universities(id) on delete cascade,
  reason text not null,
  created_at timestamptz not null default now(),
  check (old_university_id <> canonical_university_id)
);

create table public.program_redirects (
  old_program_id uuid primary key
    references public.programs(id) on delete cascade,
  canonical_program_id uuid not null
    references public.programs(id) on delete cascade,
  reason text not null,
  created_at timestamptz not null default now(),
  check (old_program_id <> canonical_program_id)
);

-- Resolve the two confirmed duplicate institution identities from the live
-- baseline without deleting either row. The earlier UUID remains canonical;
-- generated programs on every copy stay archived pending official verification.
update public.universities
set
  catalog_status = 'archived',
  is_active = false,
  archived_at = coalesce(archived_at, statement_timestamp()),
  archive_reasons = case
    when 'duplicate_university' = any (archive_reasons)
      then archive_reasons
    else array_append(archive_reasons, 'duplicate_university')
  end
where id in (
  '775cedef-a9d3-47e2-906f-475835e39e90',
  '8bd1d6a3-e6d7-4b21-a5ed-a4145bf41924'
);

insert into public.university_redirects (
  old_university_id,
  canonical_university_id,
  reason
)
select
  duplicate_pair.old_university_id,
  duplicate_pair.canonical_university_id,
  'confirmed_duplicate_live_baseline'
from (
  values
    (
      '775cedef-a9d3-47e2-906f-475835e39e90'::uuid,
      '3f285f10-1f5b-4f33-86d9-a93d91418303'::uuid
    ),
    (
      '8bd1d6a3-e6d7-4b21-a5ed-a4145bf41924'::uuid,
      '27b47a7d-233a-4adc-a34b-a77ed350807b'::uuid
    )
) as duplicate_pair(old_university_id, canonical_university_id)
where exists (
  select 1
  from public.universities
  where id = duplicate_pair.old_university_id
)
and exists (
  select 1
  from public.universities
  where id = duplicate_pair.canonical_university_id
)
on conflict (old_university_id) do update
set
  canonical_university_id = excluded.canonical_university_id,
  reason = excluded.reason;

insert into public.university_aliases (
  university_id,
  alias,
  is_official
)
select
  university_redirects.canonical_university_id,
  duplicate_university.name,
  false
from public.university_redirects
join public.universities as duplicate_university
  on duplicate_university.id = university_redirects.old_university_id
where university_redirects.reason = 'confirmed_duplicate_live_baseline'
on conflict (university_id, normalized_alias) do nothing;

-- ---------------------------------------------------------------------------
-- Publication validation
-- ---------------------------------------------------------------------------

create or replace function private.has_official_evidence(
  target_university_id uuid default null,
  target_program_id uuid default null,
  target_offering_id uuid default null,
  target_intake_id uuid default null,
  target_cost_period_id uuid default null,
  target_requirement_set_id uuid default null,
  target_claim_type text default null
)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1
    from public.catalog_evidence
    join public.catalog_sources
      on catalog_sources.id = catalog_evidence.source_id
    where catalog_sources.is_official
      and catalog_sources.verification_status = 'verified'
      and (
        target_claim_type is null
        or catalog_evidence.claim_type = target_claim_type
      )
      and (
        target_university_id is null
        or catalog_evidence.university_id = target_university_id
      )
      and (
        target_program_id is null
        or catalog_evidence.program_id = target_program_id
      )
      and (
        target_offering_id is null
        or catalog_evidence.offering_id = target_offering_id
      )
      and (
        target_intake_id is null
        or catalog_evidence.intake_id = target_intake_id
      )
      and (
        target_cost_period_id is null
        or catalog_evidence.cost_period_id = target_cost_period_id
      )
      and (
        target_requirement_set_id is null
        or catalog_evidence.requirement_set_id = target_requirement_set_id
      )
  );
$$;

create or replace function private.assert_university_publishable(
  university_uuid uuid
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  university_record public.universities%rowtype;
begin
  select *
  into university_record
  from public.universities
  where id = university_uuid;

  if not found then
    raise exception 'University % does not exist', university_uuid;
  end if;

  if university_record.canonical_name is null
    or btrim(university_record.canonical_name) = ''
    or university_record.city is null
    or btrim(university_record.city) = ''
    or lower(btrim(university_record.city)) in ('unknown', 'n/a', 'tbd')
    or university_record.lat is null
    or university_record.lng is null
    or university_record.institution_type is null
    or university_record.official_website_url is null
    or university_record.last_verified_at is null
  then
    raise exception
      'Verified university % requires canonical identity, city, coordinates, type, official website, and verification date',
      university_uuid;
  end if;

  if not exists (
    select 1
    from public.country_taxonomy
    where iso_alpha2 = university_record.country_code
      and destination_allowed
  ) then
    raise exception
      'Verified university % must be in an allowed destination',
      university_uuid;
  end if;

  if not private.has_official_evidence(
    target_university_id => university_uuid,
    target_claim_type => 'university_identity'
  ) then
    raise exception
      'Verified university % requires official identity evidence',
      university_uuid;
  end if;

  if not exists (
    select 1
    from public.catalog_verification_events
    where university_id = university_uuid
      and outcome = 'verified'
  ) then
    raise exception
      'Verified university % requires verification history',
      university_uuid;
  end if;
end;
$$;

create or replace function private.assert_program_publishable(
  program_uuid uuid,
  requested_status text default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  program_record public.programs%rowtype;
  effective_status text;
begin
  select *
  into program_record
  from public.programs
  where id = program_uuid;

  if not found then
    raise exception 'Program % does not exist', program_uuid;
  end if;

  effective_status := coalesce(requested_status, program_record.catalog_status);

  if effective_status not in ('verified_matchable', 'discovery_only') then
    return;
  end if;

  if program_record.degree_level <> 'Bachelor''s'
    or program_record.title is null
    or btrim(program_record.title) = ''
    or program_record.official_program_url is null
    or program_record.last_verified_at is null
  then
    raise exception
      'Public program % requires an exact Bachelor title, official URL, and verification date',
      program_uuid;
  end if;

  if not exists (
    select 1
    from public.universities
    join public.country_taxonomy
      on country_taxonomy.iso_alpha2 = universities.country_code
    where universities.id = program_record.university_id
      and universities.catalog_status = 'verified'
      and universities.is_active
      and country_taxonomy.destination_allowed
  ) then
    raise exception
      'Public program % requires a verified university in an allowed destination',
      program_uuid;
  end if;

  if not private.has_official_evidence(
    target_program_id => program_uuid,
    target_claim_type => 'program_identity'
  ) then
    raise exception
      'Public program % requires official program identity evidence',
      program_uuid;
  end if;

  if not exists (
    select 1
    from public.program_subjects
    where program_id = program_uuid
      and is_primary
  ) then
    raise exception
      'Public program % requires one canonical primary subject',
      program_uuid;
  end if;

  if not private.has_official_evidence(
    target_program_id => program_uuid,
    target_claim_type => 'subject_classification'
  ) then
    raise exception
      'Public program % requires official subject-classification evidence',
      program_uuid;
  end if;

  if not exists (
    select 1
    from public.program_teaching_languages
    where program_id = program_uuid
  ) then
    raise exception
      'Public program % requires at least one canonical teaching language',
      program_uuid;
  end if;

  if not private.has_official_evidence(
    target_program_id => program_uuid,
    target_claim_type => 'teaching_language'
  ) then
    raise exception
      'Public program % requires official teaching-language evidence',
      program_uuid;
  end if;

  if not exists (
    select 1
    from public.catalog_verification_events
    where program_id = program_uuid
      and outcome = 'verified'
  ) then
    raise exception
      'Public program % requires verification history',
      program_uuid;
  end if;

  if effective_status = 'discovery_only' then
    return;
  end if;

  if program_record.official_application_url is null then
    raise exception
      'Matchable program % requires an official application URL',
      program_uuid;
  end if;

  if not private.has_official_evidence(
    target_program_id => program_uuid,
    target_claim_type => 'application'
  ) then
    raise exception
      'Matchable program % requires official application evidence',
      program_uuid;
  end if;

  if not exists (
    select 1
    from public.program_offerings
    where program_id = program_uuid
      and is_active
      and private.has_official_evidence(
        target_offering_id => program_offerings.id,
        target_claim_type => 'duration_and_mode'
      )
  ) then
    raise exception
      'Matchable program % requires a sourced active offering',
      program_uuid;
  end if;

  if not exists (
    select 1
    from public.program_intakes
    join public.program_offerings
      on program_offerings.id = program_intakes.offering_id
    where program_offerings.program_id = program_uuid
      and program_offerings.is_active
      and program_intakes.is_active
      and program_intakes.application_status in (
        'upcoming',
        'open',
        'rolling'
      )
      and (
        program_intakes.deadline_type = 'rolling'
        or program_intakes.application_deadline is not null
      )
      and private.has_official_evidence(
        target_intake_id => program_intakes.id,
        target_claim_type => 'intake_and_deadline'
      )
  ) then
    raise exception
      'Matchable program % requires a sourced active intake and application window',
      program_uuid;
  end if;

  if not exists (
    select 1
    from public.program_cost_periods
    where program_cost_periods.program_id = program_uuid
      and program_cost_periods.audience = 'international'
      and program_cost_periods.is_current
      and program_cost_periods.required_fees_complete
      and exists (
        select 1
        from public.program_cost_items
        where program_cost_items.cost_period_id =
          program_cost_periods.id
          and program_cost_items.fee_type = 'tuition'
      )
      and private.has_official_evidence(
        target_cost_period_id => program_cost_periods.id,
        target_claim_type => 'cost'
      )
  ) then
    raise exception
      'Matchable program % requires sourced international tuition and complete required fees',
      program_uuid;
  end if;

  if not exists (
    select 1
    from public.program_requirement_sets
    where program_requirement_sets.program_id = program_uuid
      and program_requirement_sets.is_active
      and exists (
        select 1
        from public.program_academic_requirements
        where program_academic_requirements.requirement_set_id =
          program_requirement_sets.id
      )
      and (
        program_requirement_sets.subject_rule = 'none'
        or exists (
          select 1
          from public.program_subject_requirements
          where program_subject_requirements.requirement_set_id =
            program_requirement_sets.id
        )
      )
      and (
        program_requirement_sets.language_rule = 'none'
        or exists (
          select 1
          from public.program_language_requirements
          where program_language_requirements.requirement_set_id =
            program_requirement_sets.id
        )
      )
      and (
        program_requirement_sets.test_rule = 'none'
        or exists (
          select 1
          from public.program_test_requirements
          where program_test_requirements.requirement_set_id =
            program_requirement_sets.id
        )
      )
      and (
        program_requirement_sets.residency_scope = 'global'
        or exists (
          select 1
          from public.program_requirement_residencies
          where program_requirement_residencies.requirement_set_id =
            program_requirement_sets.id
        )
      )
      and private.has_official_evidence(
        target_requirement_set_id => program_requirement_sets.id,
        target_claim_type => 'admissions'
      )
      and exists (
        select 1
        from public.catalog_verification_events
        where catalog_verification_events.requirement_set_id =
          program_requirement_sets.id
          and catalog_verification_events.outcome = 'verified'
      )
  ) then
    raise exception
      'Matchable program % requires a complete sourced qualification-specific requirement set',
      program_uuid;
  end if;
end;
$$;

create or replace function private.sync_university_catalog_state()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.catalog_status = 'verified' then
    if tg_op = 'INSERT' then
      raise exception
        'Insert universities as draft, attach evidence, then promote';
    end if;

    new.is_active := true;
    new.archived_at := null;
    new.archive_reasons := '{}'::text[];
  else
    new.is_active := false;
    new.archived_at := coalesce(new.archived_at, statement_timestamp());
    if cardinality(new.archive_reasons) = 0 then
      new.archive_reasons := array['catalog_' || new.catalog_status];
    end if;
  end if;

  return new;
end;
$$;

create or replace function private.sync_program_catalog_state()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.catalog_status in ('verified_matchable', 'discovery_only') then
    if tg_op = 'INSERT' then
      raise exception
        'Insert programs as draft, attach evidence, then promote';
    end if;

    new.is_active := true;
    new.archived_at := null;
    new.archive_reasons := '{}'::text[];
  else
    new.is_active := false;
    new.archived_at := coalesce(new.archived_at, statement_timestamp());
    if cardinality(new.archive_reasons) = 0 then
      new.archive_reasons := array['catalog_' || new.catalog_status];
    end if;
  end if;

  return new;
end;
$$;

create trigger a_sync_university_catalog_state
before insert or update of catalog_status
on public.universities
for each row
execute function private.sync_university_catalog_state();

create trigger a_sync_program_catalog_state
before insert or update of catalog_status
on public.programs
for each row
execute function private.sync_program_catalog_state();

create or replace function private.validate_university_catalog_promotion()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.catalog_status = 'verified' then
    perform private.assert_university_publishable(new.id);
  end if;
  return null;
end;
$$;

create or replace function private.validate_program_catalog_promotion()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.catalog_status in ('verified_matchable', 'discovery_only') then
    perform private.assert_program_publishable(new.id);
  end if;
  return null;
end;
$$;

create constraint trigger validate_university_catalog_promotion
after insert or update of
  catalog_status,
  canonical_name,
  city,
  lat,
  lng,
  institution_type,
  official_website_url,
  last_verified_at,
  country_code
on public.universities
deferrable initially deferred
for each row
execute function private.validate_university_catalog_promotion();

create constraint trigger validate_program_catalog_promotion
after insert or update of
  catalog_status,
  university_id,
  title,
  degree_level,
  official_program_url,
  official_application_url,
  last_verified_at
on public.programs
deferrable initially deferred
for each row
execute function private.validate_program_catalog_promotion();

-- Re-check an already-published program whenever a dependent fact changes.
create or replace function private.recheck_program_dependency()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  target_program_id uuid;
  target_requirement_set_id uuid;
  target_cost_period_id uuid;
  target_offering_id uuid;
begin
  if tg_table_name in (
    'program_subjects',
    'program_teaching_languages',
    'program_offerings',
    'program_cost_periods',
    'program_requirement_sets'
  ) then
    if tg_op = 'DELETE' then
      target_program_id := old.program_id;
    else
      target_program_id := new.program_id;
    end if;
  elsif tg_table_name = 'program_intakes' then
    if tg_op = 'DELETE' then
      target_offering_id := old.offering_id;
    else
      target_offering_id := new.offering_id;
    end if;
    select program_id into target_program_id
    from public.program_offerings
    where id = target_offering_id;
  elsif tg_table_name = 'program_cost_items' then
    if tg_op = 'DELETE' then
      target_cost_period_id := old.cost_period_id;
    else
      target_cost_period_id := new.cost_period_id;
    end if;
    select program_id into target_program_id
    from public.program_cost_periods
    where id = target_cost_period_id;
  elsif tg_table_name in (
    'program_requirement_residencies',
    'program_academic_requirements',
    'program_subject_requirements',
    'program_language_requirements',
    'program_test_requirements'
  ) then
    if tg_op = 'DELETE' then
      target_requirement_set_id := old.requirement_set_id;
    else
      target_requirement_set_id := new.requirement_set_id;
    end if;
    select program_id into target_program_id
    from public.program_requirement_sets
    where id = target_requirement_set_id;
  end if;

  if target_program_id is not null and exists (
    select 1
    from public.programs
    where id = target_program_id
      and catalog_status in ('verified_matchable', 'discovery_only')
  ) then
    perform private.assert_program_publishable(target_program_id);
  end if;

  return null;
end;
$$;

create constraint trigger recheck_program_teaching_languages
after insert or update or delete on public.program_teaching_languages
deferrable initially deferred
for each row execute function private.recheck_program_dependency();
create constraint trigger recheck_program_subjects
after insert or update or delete on public.program_subjects
deferrable initially deferred
for each row execute function private.recheck_program_dependency();
create constraint trigger recheck_program_offerings
after insert or update or delete on public.program_offerings
deferrable initially deferred
for each row execute function private.recheck_program_dependency();
create constraint trigger recheck_program_intakes
after insert or update or delete on public.program_intakes
deferrable initially deferred
for each row execute function private.recheck_program_dependency();
create constraint trigger recheck_program_cost_periods
after insert or update or delete on public.program_cost_periods
deferrable initially deferred
for each row execute function private.recheck_program_dependency();
create constraint trigger recheck_program_cost_items
after insert or update or delete on public.program_cost_items
deferrable initially deferred
for each row execute function private.recheck_program_dependency();
create constraint trigger recheck_program_requirement_sets
after insert or update or delete on public.program_requirement_sets
deferrable initially deferred
for each row execute function private.recheck_program_dependency();
create constraint trigger recheck_program_requirement_residencies
after insert or update or delete on public.program_requirement_residencies
deferrable initially deferred
for each row execute function private.recheck_program_dependency();
create constraint trigger recheck_program_academic_requirements
after insert or update or delete on public.program_academic_requirements
deferrable initially deferred
for each row execute function private.recheck_program_dependency();
create constraint trigger recheck_program_subject_requirements
after insert or update or delete on public.program_subject_requirements
deferrable initially deferred
for each row execute function private.recheck_program_dependency();
create constraint trigger recheck_program_language_requirements
after insert or update or delete on public.program_language_requirements
deferrable initially deferred
for each row execute function private.recheck_program_dependency();
create constraint trigger recheck_program_test_requirements
after insert or update or delete on public.program_test_requirements
deferrable initially deferred
for each row execute function private.recheck_program_dependency();

-- Evidence changes can invalidate either a university or any program fact.
create or replace function private.recheck_catalog_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  evidence_record public.catalog_evidence%rowtype;
  target_program_id uuid;
begin
  if tg_op = 'DELETE' then
    evidence_record := old;
  else
    evidence_record := new;
  end if;

  if evidence_record.university_id is not null and exists (
    select 1
    from public.universities
    where id = evidence_record.university_id
      and catalog_status = 'verified'
  ) then
    perform private.assert_university_publishable(evidence_record.university_id);
  end if;

  target_program_id := evidence_record.program_id;

  if target_program_id is null and evidence_record.offering_id is not null then
    select program_id into target_program_id
    from public.program_offerings
    where id = evidence_record.offering_id;
  end if;

  if target_program_id is null and evidence_record.intake_id is not null then
    select program_offerings.program_id into target_program_id
    from public.program_intakes
    join public.program_offerings
      on program_offerings.id = program_intakes.offering_id
    where program_intakes.id = evidence_record.intake_id;
  end if;

  if target_program_id is null
    and evidence_record.cost_period_id is not null
  then
    select program_id into target_program_id
    from public.program_cost_periods
    where id = evidence_record.cost_period_id;
  end if;

  if target_program_id is null
    and evidence_record.requirement_set_id is not null
  then
    select program_id into target_program_id
    from public.program_requirement_sets
    where id = evidence_record.requirement_set_id;
  end if;

  if target_program_id is not null and exists (
    select 1
    from public.programs
    where id = target_program_id
      and catalog_status in ('verified_matchable', 'discovery_only')
  ) then
    perform private.assert_program_publishable(target_program_id);
  end if;

  return null;
end;
$$;

create constraint trigger recheck_catalog_evidence
after insert or update or delete on public.catalog_evidence
deferrable initially deferred
for each row execute function private.recheck_catalog_evidence();

create or replace function private.recheck_catalog_verification_event()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  event_record public.catalog_verification_events%rowtype;
  target_program_id uuid;
begin
  if tg_op = 'DELETE' then
    event_record := old;
  else
    event_record := new;
  end if;

  if event_record.university_id is not null and exists (
    select 1
    from public.universities
    where id = event_record.university_id
      and catalog_status = 'verified'
  ) then
    perform private.assert_university_publishable(event_record.university_id);
  end if;

  target_program_id := event_record.program_id;
  if target_program_id is null
    and event_record.requirement_set_id is not null
  then
    select program_id into target_program_id
    from public.program_requirement_sets
    where id = event_record.requirement_set_id;
  end if;

  if target_program_id is not null and exists (
    select 1
    from public.programs
    where id = target_program_id
      and catalog_status in ('verified_matchable', 'discovery_only')
  ) then
    perform private.assert_program_publishable(target_program_id);
  end if;

  return null;
end;
$$;

create constraint trigger recheck_catalog_verification_events
after insert or update or delete on public.catalog_verification_events
deferrable initially deferred
for each row execute function private.recheck_catalog_verification_event();

create or replace function private.prevent_verification_event_mutation()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception
    'Catalog verification events are append-only; record a new event instead';
end;
$$;

create trigger prevent_verification_event_mutation
before update or delete on public.catalog_verification_events
for each row execute function private.prevent_verification_event_mutation();

create or replace function private.protect_published_catalog_source()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if (
    new.verification_status <> 'verified'
    or not new.is_official
    or new.canonical_url <> old.canonical_url
  ) and exists (
    select 1
    from public.catalog_evidence
    where catalog_evidence.source_id = old.id
      and (
        (
          catalog_evidence.university_id is not null
          and exists (
            select 1
            from public.universities
            where universities.id = catalog_evidence.university_id
              and universities.catalog_status = 'verified'
          )
        )
        or (
          catalog_evidence.program_id is not null
          and private.is_active_bachelor_program(
            catalog_evidence.program_id
          )
        )
        or (
          catalog_evidence.offering_id is not null
          and exists (
            select 1
            from public.program_offerings
            where program_offerings.id =
              catalog_evidence.offering_id
              and private.is_active_bachelor_program(
                program_offerings.program_id
              )
          )
        )
        or (
          catalog_evidence.intake_id is not null
          and exists (
            select 1
            from public.program_intakes
            join public.program_offerings
              on program_offerings.id =
                program_intakes.offering_id
            where program_intakes.id =
              catalog_evidence.intake_id
              and private.is_active_bachelor_program(
                program_offerings.program_id
              )
          )
        )
        or (
          catalog_evidence.cost_period_id is not null
          and exists (
            select 1
            from public.program_cost_periods
            where program_cost_periods.id =
              catalog_evidence.cost_period_id
              and private.is_active_bachelor_program(
                program_cost_periods.program_id
              )
          )
        )
        or (
          catalog_evidence.requirement_set_id is not null
          and exists (
            select 1
            from public.program_requirement_sets
            where program_requirement_sets.id =
              catalog_evidence.requirement_set_id
              and private.is_active_bachelor_program(
                program_requirement_sets.program_id
              )
          )
        )
      )
  ) then
    raise exception
      'Demote the published catalog entity before invalidating source %',
      old.id;
  end if;

  return new;
end;
$$;

create trigger protect_published_catalog_source
before update of verification_status, is_official, canonical_url
on public.catalog_sources
for each row
execute function private.protect_published_catalog_source();

-- ---------------------------------------------------------------------------
-- RLS predicates, policies, grants, and indexes
-- ---------------------------------------------------------------------------

create or replace function private.is_public_bachelor_program(
  program_uuid uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.programs
    join public.universities
      on universities.id = programs.university_id
    join public.country_taxonomy
      on country_taxonomy.iso_alpha2 = universities.country_code
    where programs.id = program_uuid
      and programs.catalog_status in (
        'verified_matchable',
        'discovery_only'
      )
      and programs.is_active
      and programs.degree_level = 'Bachelor''s'
      and universities.catalog_status = 'verified'
      and universities.is_active
      and country_taxonomy.destination_allowed
  );
$$;

create or replace function private.is_active_destination_university(
  university_uuid uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.universities
    join public.country_taxonomy
      on country_taxonomy.iso_alpha2 = universities.country_code
    where universities.id = university_uuid
      and universities.catalog_status = 'verified'
      and universities.is_active
      and country_taxonomy.destination_allowed
      and exists (
        select 1
        from public.programs
        where programs.university_id = universities.id
          and private.is_public_bachelor_program(programs.id)
      )
  );
$$;

create or replace function private.is_active_bachelor_program(
  program_uuid uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_public_bachelor_program(program_uuid);
$$;

revoke all on function private.has_official_evidence(
  uuid, uuid, uuid, uuid, uuid, uuid, text
) from public, anon, authenticated, service_role;
revoke all on function private.assert_university_publishable(uuid)
  from public, anon, authenticated, service_role;
revoke all on function private.assert_program_publishable(uuid, text)
  from public, anon, authenticated, service_role;
revoke all on function private.sync_university_catalog_state()
  from public, anon, authenticated, service_role;
revoke all on function private.sync_program_catalog_state()
  from public, anon, authenticated, service_role;
revoke all on function private.validate_university_catalog_promotion()
  from public, anon, authenticated, service_role;
revoke all on function private.validate_program_catalog_promotion()
  from public, anon, authenticated, service_role;
revoke all on function private.recheck_program_dependency()
  from public, anon, authenticated, service_role;
revoke all on function private.recheck_catalog_evidence()
  from public, anon, authenticated, service_role;
revoke all on function private.recheck_catalog_verification_event()
  from public, anon, authenticated, service_role;
revoke all on function private.prevent_verification_event_mutation()
  from public, anon, authenticated, service_role;
revoke all on function private.protect_published_catalog_source()
  from public, anon, authenticated, service_role;
revoke all on function private.is_public_bachelor_program(uuid)
  from public, anon, authenticated, service_role;
revoke all on function private.is_active_destination_university(uuid)
  from public, anon, authenticated, service_role;
revoke all on function private.is_active_bachelor_program(uuid)
  from public, anon, authenticated, service_role;

grant execute on function private.is_public_bachelor_program(uuid)
  to anon, authenticated, service_role;
grant execute on function private.is_active_destination_university(uuid)
  to anon, authenticated, service_role;
grant execute on function private.is_active_bachelor_program(uuid)
  to anon, authenticated, service_role;

create index university_aliases_university_id_idx
  on public.university_aliases (university_id);
create index university_aliases_normalized_alias_idx
  on public.university_aliases (normalized_alias);
create index subject_taxonomy_parent_code_idx
  on public.subject_taxonomy (parent_code)
  where parent_code is not null;
create index qualification_systems_diploma_country_code_idx
  on public.qualification_systems (diploma_country_code)
  where diploma_country_code is not null;
create index program_subjects_subject_code_idx
  on public.program_subjects (subject_code);
create index program_offerings_program_id_idx
  on public.program_offerings (program_id);
create index program_intakes_offering_id_idx
  on public.program_intakes (offering_id);
create index program_cost_periods_program_id_idx
  on public.program_cost_periods (program_id);
create index program_cost_items_cost_period_id_idx
  on public.program_cost_items (cost_period_id);
create index program_requirement_sets_program_id_idx
  on public.program_requirement_sets (program_id);
create index program_requirement_sets_qualification_system_id_idx
  on public.program_requirement_sets (qualification_system_id);
create index program_requirement_sets_diploma_country_code_idx
  on public.program_requirement_sets (diploma_country_code)
  where diploma_country_code is not null;
create index program_requirement_residencies_country_idx
  on public.program_requirement_residencies (country_code);
create index program_academic_requirements_requirement_set_id_idx
  on public.program_academic_requirements (requirement_set_id);
create index program_subject_requirements_requirement_set_id_idx
  on public.program_subject_requirements (requirement_set_id);
create index program_language_requirements_requirement_set_id_idx
  on public.program_language_requirements (requirement_set_id);
create index program_test_requirements_requirement_set_id_idx
  on public.program_test_requirements (requirement_set_id);
create index catalog_evidence_source_id_idx
  on public.catalog_evidence (source_id);
create index catalog_evidence_university_id_idx
  on public.catalog_evidence (university_id)
  where university_id is not null;
create index catalog_evidence_program_id_idx
  on public.catalog_evidence (program_id)
  where program_id is not null;
create index catalog_evidence_offering_id_idx
  on public.catalog_evidence (offering_id)
  where offering_id is not null;
create index catalog_evidence_intake_id_idx
  on public.catalog_evidence (intake_id)
  where intake_id is not null;
create index catalog_evidence_cost_period_id_idx
  on public.catalog_evidence (cost_period_id)
  where cost_period_id is not null;
create index catalog_evidence_requirement_set_id_idx
  on public.catalog_evidence (requirement_set_id)
  where requirement_set_id is not null;
create index catalog_verification_events_source_id_idx
  on public.catalog_verification_events (source_id)
  where source_id is not null;
create index catalog_verification_events_university_id_idx
  on public.catalog_verification_events (university_id)
  where university_id is not null;
create index catalog_verification_events_program_id_idx
  on public.catalog_verification_events (program_id)
  where program_id is not null;
create index catalog_verification_events_requirement_set_id_idx
  on public.catalog_verification_events (requirement_set_id)
  where requirement_set_id is not null;
create index university_redirects_canonical_id_idx
  on public.university_redirects (canonical_university_id);
create index program_redirects_canonical_id_idx
  on public.program_redirects (canonical_program_id);
create index universities_verified_country_code_idx
  on public.universities (country_code)
  where catalog_status = 'verified';
create index programs_public_university_id_idx
  on public.programs (university_id, catalog_status)
  where catalog_status in ('verified_matchable', 'discovery_only');

alter table public.subject_taxonomy enable row level security;
alter table public.qualification_systems enable row level security;
alter table public.university_aliases enable row level security;
alter table public.program_subjects enable row level security;
alter table public.program_teaching_languages enable row level security;
alter table public.program_offerings enable row level security;
alter table public.program_intakes enable row level security;
alter table public.program_cost_periods enable row level security;
alter table public.program_cost_items enable row level security;
alter table public.program_requirement_sets enable row level security;
alter table public.program_requirement_residencies enable row level security;
alter table public.program_academic_requirements enable row level security;
alter table public.program_subject_requirements enable row level security;
alter table public.program_language_requirements enable row level security;
alter table public.program_test_requirements enable row level security;
alter table public.catalog_sources enable row level security;
alter table public.catalog_evidence enable row level security;
alter table public.catalog_verification_events enable row level security;
alter table public.university_redirects enable row level security;
alter table public.program_redirects enable row level security;

drop policy if exists catalog_read_universities
  on public.universities;
drop policy if exists catalog_read_programs
  on public.programs;
drop policy if exists catalog_read_scholarships
  on public.scholarships;
drop policy if exists catalog_read_university_profiles
  on public.university_profiles;
drop policy if exists catalog_read_university_sources
  on public.university_sources;
drop policy if exists catalog_read_program_intelligence
  on public.program_intelligence;
drop policy if exists user_pipelines_select_own
  on public.user_pipelines;
drop policy if exists user_pipelines_insert_own
  on public.user_pipelines;

create policy catalog_read_universities
on public.universities
for select
to anon, authenticated
using (private.is_active_destination_university(id));

create policy catalog_read_programs
on public.programs
for select
to anon, authenticated
using (private.is_public_bachelor_program(id));

create policy subject_taxonomy_read
on public.subject_taxonomy
for select
to anon, authenticated
using (true);

create policy qualification_systems_read
on public.qualification_systems
for select
to anon, authenticated
using (is_active);

create policy university_aliases_read
on public.university_aliases
for select
to anon, authenticated
using (private.is_active_destination_university(university_id));

create policy program_subjects_read
on public.program_subjects
for select
to anon, authenticated
using (private.is_public_bachelor_program(program_id));

create policy program_teaching_languages_read
on public.program_teaching_languages
for select
to anon, authenticated
using (private.is_public_bachelor_program(program_id));

create policy program_offerings_read
on public.program_offerings
for select
to anon, authenticated
using (
  is_active
  and private.is_public_bachelor_program(program_id)
);

create policy program_intakes_read
on public.program_intakes
for select
to anon, authenticated
using (
  is_active
  and exists (
    select 1
    from public.program_offerings
    where program_offerings.id = program_intakes.offering_id
      and private.is_public_bachelor_program(
        program_offerings.program_id
      )
  )
);

create policy program_cost_periods_read
on public.program_cost_periods
for select
to anon, authenticated
using (
  is_current
  and private.is_public_bachelor_program(program_id)
);

create policy program_cost_items_read
on public.program_cost_items
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.program_cost_periods
    where program_cost_periods.id =
      program_cost_items.cost_period_id
      and private.is_public_bachelor_program(
        program_cost_periods.program_id
      )
  )
);

create policy program_requirement_sets_read
on public.program_requirement_sets
for select
to anon, authenticated
using (
  is_active
  and private.is_public_bachelor_program(program_id)
);

create policy program_requirement_residencies_read
on public.program_requirement_residencies
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.program_requirement_sets
    where program_requirement_sets.id =
      program_requirement_residencies.requirement_set_id
      and private.is_public_bachelor_program(
        program_requirement_sets.program_id
      )
  )
);

create policy program_academic_requirements_read
on public.program_academic_requirements
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.program_requirement_sets
    where program_requirement_sets.id =
      program_academic_requirements.requirement_set_id
      and private.is_public_bachelor_program(
        program_requirement_sets.program_id
      )
  )
);

create policy program_subject_requirements_read
on public.program_subject_requirements
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.program_requirement_sets
    where program_requirement_sets.id =
      program_subject_requirements.requirement_set_id
      and private.is_public_bachelor_program(
        program_requirement_sets.program_id
      )
  )
);

create policy program_language_requirements_read
on public.program_language_requirements
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.program_requirement_sets
    where program_requirement_sets.id =
      program_language_requirements.requirement_set_id
      and private.is_public_bachelor_program(
        program_requirement_sets.program_id
      )
  )
);

create policy program_test_requirements_read
on public.program_test_requirements
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.program_requirement_sets
    where program_requirement_sets.id =
      program_test_requirements.requirement_set_id
      and private.is_public_bachelor_program(
        program_requirement_sets.program_id
      )
  )
);

create policy university_redirects_read
on public.university_redirects
for select
to anon, authenticated
using (
  private.is_active_destination_university(canonical_university_id)
);

create policy program_redirects_read
on public.program_redirects
for select
to anon, authenticated
using (private.is_public_bachelor_program(canonical_program_id));

create policy user_pipelines_select_own
on public.user_pipelines
for select
to authenticated
using (
  user_id = (select auth.jwt() ->> 'sub')
  and private.is_active_destination_university(university_id)
);

create policy user_pipelines_insert_own
on public.user_pipelines
for insert
to authenticated
with check (
  user_id = (select auth.jwt() ->> 'sub')
  and private.is_active_destination_university(university_id)
);

-- Legacy AI narrative/intelligence and generated sources are retained for
-- audit but removed from the Data API. Scholarships remain unavailable until
-- they receive the same source-backed treatment.
revoke all on table
  public.scholarships,
  public.university_profiles,
  public.university_sources,
  public.program_intelligence,
  public.catalog_sources,
  public.catalog_evidence,
  public.catalog_verification_events
from public, anon, authenticated;

grant select on table
  public.subject_taxonomy,
  public.qualification_systems,
  public.university_aliases,
  public.program_subjects,
  public.program_teaching_languages,
  public.program_offerings,
  public.program_intakes,
  public.program_cost_periods,
  public.program_cost_items,
  public.program_requirement_sets,
  public.program_requirement_residencies,
  public.program_academic_requirements,
  public.program_subject_requirements,
  public.program_language_requirements,
  public.program_test_requirements,
  public.university_redirects,
  public.program_redirects
to anon, authenticated;

grant select, insert, update, delete on table
  public.subject_taxonomy,
  public.qualification_systems,
  public.university_aliases,
  public.program_subjects,
  public.program_teaching_languages,
  public.program_offerings,
  public.program_intakes,
  public.program_cost_periods,
  public.program_cost_items,
  public.program_requirement_sets,
  public.program_requirement_residencies,
  public.program_academic_requirements,
  public.program_subject_requirements,
  public.program_language_requirements,
  public.program_test_requirements,
  public.catalog_sources,
  public.catalog_evidence,
  public.university_redirects,
  public.program_redirects
to service_role;

grant select, insert on table public.catalog_verification_events
to service_role;

comment on column public.universities.catalog_status is
  'Canonical Stage 3 lifecycle. Only verified universities can be public.';
comment on column public.programs.catalog_status is
  'verified_matchable requires complete sourced admissions/cost data; discovery_only is visible but never match-compatible.';
comment on table public.catalog_sources is
  'Canonical source registry. Research leads cannot satisfy publication validation.';
comment on table public.catalog_verification_events is
  'Append-only verification history; never exposed to anonymous clients.';
