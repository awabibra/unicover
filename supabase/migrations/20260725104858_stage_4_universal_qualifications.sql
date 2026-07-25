-- Stage 4: universal Bachelor applicant and qualification model.
--
-- This migration is deliberately non-destructive:
--   * Stage 3 requirement leaves are moved to the unexposed private schema.
--   * Existing profile columns remain available for rollback, but are deprecated.
--   * No applicant, catalog, or program row is deleted.
--   * Reference fixture DML is limited to sourced qualification/test metadata.

-- ---------------------------------------------------------------------------
-- Official qualification sources, awarding bodies, and exact credentials
-- ---------------------------------------------------------------------------

create table public.qualification_sources (
  id uuid primary key default gen_random_uuid(),
  canonical_url text not null unique
    check (canonical_url ~* '^https?://[^[:space:]]+$'),
  title text not null,
  publisher text not null,
  jurisdiction_country_code text
    references public.country_taxonomy(iso_alpha2)
    on update cascade on delete restrict,
  source_date date,
  retrieved_at timestamptz not null default now(),
  last_checked_at timestamptz not null,
  is_official boolean not null default true,
  verification_status text not null default 'verified'
    check (
      verification_status in ('pending', 'verified', 'invalid', 'archived')
    )
);

create table public.awarding_bodies (
  id uuid primary key default gen_random_uuid(),
  code text not null unique
    check (code ~ '^[A-Z0-9][A-Z0-9_-]{1,47}$'),
  canonical_name text not null,
  country_code text
    references public.country_taxonomy(iso_alpha2)
    on update cascade on delete restrict,
  is_global boolean not null default false,
  official_website_url text not null
    check (official_website_url ~* '^https?://[^[:space:]]+$'),
  source_id uuid not null
    references public.qualification_sources(id) on delete restrict,
  verification_status text not null default 'verified'
    check (
      verification_status in ('draft', 'verified', 'archived')
    ),
  last_verified_at timestamptz not null,
  constraint awarding_bodies_country_scope_check check (
    (is_global and country_code is null)
    or (not is_global and country_code is not null)
  )
);

alter table public.qualification_systems
  add column awarding_body_id uuid
    references public.awarding_bodies(id) on delete restrict,
  add column primary_source_id uuid
    references public.qualification_sources(id) on delete restrict,
  add column verification_status text not null default 'draft',
  add column passing_standard_kind text,
  add column passing_standard_text text,
  add column last_verified_at timestamptz;

alter table public.qualification_systems
  add constraint qualification_systems_verification_status_check check (
    verification_status in ('draft', 'verified', 'archived')
  ),
  add constraint qualification_systems_passing_standard_kind_check check (
    passing_standard_kind is null
    or passing_standard_kind in ('numeric', 'grade_band', 'described')
  ),
  add constraint qualification_systems_verified_shape_check check (
    verification_status <> 'verified'
    or (
      awarding_body_id is not null
      and primary_source_id is not null
      and passing_standard_kind is not null
      and passing_standard_text is not null
      and btrim(passing_standard_text) <> ''
      and last_verified_at is not null
    )
  );

create table public.qualification_system_countries (
  qualification_system_id uuid not null
    references public.qualification_systems(id) on delete cascade,
  country_code text not null
    references public.country_taxonomy(iso_alpha2)
    on update cascade on delete restrict,
  relationship text not null
    check (relationship in ('national', 'offered', 'recognized')),
  primary key (qualification_system_id, country_code)
);

create table public.qualification_aliases (
  id uuid primary key default gen_random_uuid(),
  qualification_system_id uuid not null
    references public.qualification_systems(id) on delete cascade,
  alias text not null check (btrim(alias) <> ''),
  normalized_alias text generated always as (
    lower(regexp_replace(btrim(alias), '[^[:alnum:]]+', '', 'g'))
  ) stored,
  diploma_country_code text
    references public.country_taxonomy(iso_alpha2)
    on update cascade on delete restrict,
  language_tag text
    check (
      language_tag is null
      or language_tag ~ '^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$'
    ),
  is_official boolean not null default false,
  source_id uuid not null
    references public.qualification_sources(id) on delete restrict,
  constraint qualification_aliases_identity_key
    unique nulls not distinct (
      qualification_system_id,
      normalized_alias,
      diploma_country_code
    )
);

create table public.qualification_grading_scales (
  id uuid primary key default gen_random_uuid(),
  qualification_system_id uuid not null
    references public.qualification_systems(id) on delete cascade,
  code text not null
    check (code ~ '^[A-Z0-9][A-Z0-9_-]{1,47}$'),
  name text not null,
  applies_to text not null
    check (applies_to in ('overall', 'subject', 'both')),
  value_type text not null
    check (value_type in ('numeric', 'ordinal', 'pass_fail')),
  direction text not null
    check (
      direction in (
        'higher_is_better',
        'lower_is_better',
        'ordered_labels',
        'pass_fail'
      )
    ),
  numeric_min numeric(10,3),
  numeric_max numeric(10,3),
  passing_numeric numeric(10,3),
  source_id uuid not null
    references public.qualification_sources(id) on delete restrict,
  verification_status text not null default 'verified'
    check (
      verification_status in ('draft', 'verified', 'archived')
    ),
  last_verified_at timestamptz not null,
  unique (qualification_system_id, code),
  constraint qualification_grading_scales_numeric_check check (
    (
      value_type = 'numeric'
      and numeric_min is not null
      and numeric_max is not null
      and numeric_min < numeric_max
      and direction in ('higher_is_better', 'lower_is_better')
      and (
        passing_numeric is null
        or passing_numeric between numeric_min and numeric_max
      )
    )
    or (
      value_type = 'ordinal'
      and numeric_min is null
      and numeric_max is null
      and passing_numeric is null
      and direction = 'ordered_labels'
    )
    or (
      value_type = 'pass_fail'
      and numeric_min is null
      and numeric_max is null
      and passing_numeric is null
      and direction = 'pass_fail'
    )
  )
);

create table public.qualification_grade_bands (
  id uuid primary key default gen_random_uuid(),
  grading_scale_id uuid not null
    references public.qualification_grading_scales(id) on delete cascade,
  code text not null,
  label text not null,
  sort_rank smallint not null check (sort_rank > 0),
  is_passing boolean,
  unique (grading_scale_id, code),
  unique (grading_scale_id, sort_rank)
);

create table public.secondary_subjects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique
    check (code ~ '^[A-Z0-9][A-Z0-9_-]{1,47}$'),
  canonical_name text not null unique,
  is_active boolean not null default true
);

create table public.secondary_subject_aliases (
  id uuid primary key default gen_random_uuid(),
  secondary_subject_id uuid not null
    references public.secondary_subjects(id) on delete cascade,
  alias text not null,
  normalized_alias text generated always as (
    lower(regexp_replace(btrim(alias), '[^[:alnum:]]+', '', 'g'))
  ) stored,
  language_tag text,
  unique (secondary_subject_id, normalized_alias)
);

create table public.qualification_subject_levels (
  id uuid primary key default gen_random_uuid(),
  qualification_system_id uuid not null
    references public.qualification_systems(id) on delete cascade,
  code text not null,
  name text not null,
  sort_rank smallint,
  unique (qualification_system_id, code)
);

-- ---------------------------------------------------------------------------
-- Language and standardized assessment registries
-- ---------------------------------------------------------------------------

create table public.assessment_definitions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique
    check (code ~ '^[A-Z0-9][A-Z0-9_-]{1,47}$'),
  canonical_name text not null,
  category text not null
    check (category in ('language', 'standardized')),
  language_tag text
    check (
      language_tag is null
      or language_tag ~ '^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$'
    ),
  awarding_body_name text not null,
  validity_months smallint check (validity_months is null or validity_months > 0),
  source_id uuid not null
    references public.qualification_sources(id) on delete restrict,
  verification_status text not null default 'verified'
    check (
      verification_status in ('draft', 'verified', 'archived')
    ),
  last_verified_at timestamptz not null,
  constraint assessment_definitions_language_check check (
    (category = 'language' and language_tag is not null)
    or (category = 'standardized' and language_tag is null)
  )
);

create table public.assessment_scales (
  id uuid primary key default gen_random_uuid(),
  assessment_definition_id uuid not null
    references public.assessment_definitions(id) on delete cascade,
  code text not null,
  name text not null,
  numeric_min numeric(10,3) not null,
  numeric_max numeric(10,3) not null,
  increment numeric(10,3),
  direction text not null default 'higher_is_better'
    check (direction in ('higher_is_better', 'lower_is_better')),
  unique (assessment_definition_id, code),
  check (numeric_min < numeric_max),
  check (increment is null or increment > 0)
);

create table public.assessment_components (
  id uuid primary key default gen_random_uuid(),
  assessment_definition_id uuid not null
    references public.assessment_definitions(id) on delete cascade,
  code text not null,
  name text not null,
  grading_scale_id uuid not null
    references public.assessment_scales(id) on delete restrict,
  unique (assessment_definition_id, code)
);

-- Recognition is deliberately modeled without conversion factors or grades.
create table public.qualification_equivalencies (
  id uuid primary key default gen_random_uuid(),
  source_qualification_system_id uuid not null
    references public.qualification_systems(id) on delete cascade,
  reference_qualification_system_id uuid
    references public.qualification_systems(id) on delete restrict,
  jurisdiction_country_code text not null
    references public.country_taxonomy(iso_alpha2)
    on update cascade on delete restrict,
  recognition_scope text not null
    check (
      recognition_scope in ('secondary_completion', 'bachelor_entry')
    ),
  recognition_decision text not null
    check (
      recognition_decision in (
        'recognized',
        'conditionally_recognized',
        'not_recognized'
      )
    ),
  effective_from date,
  effective_to date,
  evidence_date date not null,
  notes text not null check (btrim(notes) <> ''),
  source_id uuid not null
    references public.qualification_sources(id) on delete restrict,
  review_status text not null
    check (review_status in ('verified', 'provisional', 'archived')),
  confidence text not null
    check (confidence in ('high', 'medium', 'low')),
  check (effective_to is null or effective_from is null or effective_to >= effective_from),
  check (
    reference_qualification_system_id is null
    or reference_qualification_system_id <> source_qualification_system_id
  )
);

-- ---------------------------------------------------------------------------
-- Applicant-owned credentials and assessment attempts
-- ---------------------------------------------------------------------------

create table public.applicant_secondary_credentials (
  id uuid primary key default gen_random_uuid(),
  user_id text not null
    references public.user_profiles(id) on delete cascade,
  claimed_qualification_system_id uuid
    references public.qualification_systems(id) on delete restrict,
  diploma_country_code text not null
    references public.country_taxonomy(iso_alpha2)
    on update cascade on delete restrict,
  exact_credential_name text not null check (btrim(exact_credential_name) <> ''),
  awarding_body_id uuid
    references public.awarding_bodies(id) on delete restrict,
  awarding_body_name_raw text,
  awarding_body_unknown boolean not null default false,
  completion_status text not null
    check (completion_status in ('completed', 'in_progress')),
  graduation_year smallint not null
    check (graduation_year between 1950 and 2200),
  result_kind text not null
    check (result_kind in ('final', 'predicted')),
  overall_grading_scale_id uuid
    references public.qualification_grading_scales(id) on delete restrict,
  original_scale_name text not null check (btrim(original_scale_name) <> ''),
  raw_result text not null check (btrim(raw_result) <> ''),
  overall_numeric_value numeric(10,3),
  overall_grade_band_id uuid
    references public.qualification_grade_bands(id) on delete restrict,
  school_name text,
  school_country_code text
    references public.country_taxonomy(iso_alpha2)
    on update cascade on delete restrict,
  school_city text,
  school_website_url text
    check (
      school_website_url is null
      or school_website_url ~* '^https?://[^[:space:]]+$'
    ),
  capture_method text not null default 'manual'
    check (
      capture_method in ('manual', 'registry_selection', 'ai_extracted')
    ),
  applicant_confirmed_at timestamptz,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  constraint applicant_credentials_awarding_body_check check (
    num_nonnulls(awarding_body_id, awarding_body_name_raw)
      + awarding_body_unknown::integer >= 1
  ),
  constraint applicant_credentials_result_state_check check (
    (completion_status = 'completed' and result_kind = 'final')
    or completion_status = 'in_progress'
  ),
  constraint applicant_credentials_structured_result_check check (
    num_nonnulls(overall_numeric_value, overall_grade_band_id) <= 1
  ),
  constraint applicant_credentials_ai_confirmation_check check (
    capture_method <> 'ai_extracted'
    or applicant_confirmed_at is not null
  )
);

create unique index applicant_credentials_one_primary_idx
  on public.applicant_secondary_credentials (user_id)
  where is_primary;

create table public.applicant_credential_subjects (
  id uuid primary key default gen_random_uuid(),
  credential_id uuid not null,
  user_id text not null,
  secondary_subject_id uuid
    references public.secondary_subjects(id) on delete restrict,
  raw_subject_name text not null check (btrim(raw_subject_name) <> ''),
  subject_level_id uuid
    references public.qualification_subject_levels(id) on delete restrict,
  raw_level text,
  grading_scale_id uuid
    references public.qualification_grading_scales(id) on delete restrict,
  raw_grade text not null check (btrim(raw_grade) <> ''),
  numeric_grade numeric(10,3),
  grade_band_id uuid
    references public.qualification_grade_bands(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (credential_id, user_id)
    references public.applicant_secondary_credentials(id, user_id)
    on delete cascade,
  check (num_nonnulls(numeric_grade, grade_band_id) <= 1)
);

create table public.applicant_credential_mappings (
  credential_id uuid primary key,
  user_id text not null,
  qualification_system_id uuid
    references public.qualification_systems(id) on delete restrict,
  review_state text not null
    check (
      review_state in (
        'verified',
        'provisionally_mapped',
        'needs_review',
        'unsupported'
      )
    ),
  confidence text not null
    check (confidence in ('high', 'medium', 'low', 'unknown')),
  mapping_method text not null
    check (
      mapping_method in (
        'exact_registry_selection',
        'official_alias',
        'manual_review',
        'ai_draft',
        'unknown'
      )
    ),
  source_alias_id uuid
    references public.qualification_aliases(id) on delete restrict,
  reviewed_at timestamptz,
  notes text,
  foreign key (credential_id, user_id)
    references public.applicant_secondary_credentials(id, user_id)
    on delete cascade,
  constraint applicant_credential_mappings_state_check check (
    (
      review_state in ('verified', 'provisionally_mapped')
      and qualification_system_id is not null
    )
    or review_state in ('needs_review', 'unsupported')
  ),
  constraint applicant_credential_mappings_ai_check check (
    mapping_method <> 'ai_draft'
    or (
      review_state = 'needs_review'
      and confidence in ('low', 'unknown')
    )
  ),
  constraint applicant_credential_mappings_method_check check (
    (
      review_state = 'verified'
      and mapping_method in ('exact_registry_selection', 'manual_review')
    )
    or (
      review_state = 'provisionally_mapped'
      and mapping_method = 'official_alias'
    )
    or (
      review_state = 'needs_review'
      and mapping_method in ('unknown', 'ai_draft', 'manual_review')
    )
    or (
      review_state = 'unsupported'
      and mapping_method = 'manual_review'
    )
  ),
  constraint applicant_credential_mappings_alias_check check (
    (mapping_method = 'official_alias' and source_alias_id is not null)
    or (mapping_method <> 'official_alias' and source_alias_id is null)
  )
);

create table public.applicant_assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id text not null
    references public.user_profiles(id) on delete cascade,
  assessment_definition_id uuid
    references public.assessment_definitions(id) on delete restrict,
  category text not null
    check (category in ('language', 'standardized')),
  raw_test_name text not null check (btrim(raw_test_name) <> ''),
  attempt_status text not null
    check (attempt_status in ('completed', 'planned')),
  test_date date,
  grading_scale_id uuid
    references public.assessment_scales(id) on delete restrict,
  raw_overall_score text,
  overall_numeric_score numeric(10,3),
  result_kind text not null default 'final'
    check (result_kind in ('final', 'predicted')),
  capture_method text not null default 'manual'
    check (
      capture_method in ('manual', 'registry_selection', 'ai_extracted')
    ),
  applicant_confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  constraint applicant_assessment_attempts_status_check check (
    (
      attempt_status = 'planned'
      and overall_numeric_score is null
      and result_kind = 'predicted'
    )
    or attempt_status = 'completed'
  ),
  constraint applicant_assessment_attempts_ai_check check (
    capture_method <> 'ai_extracted'
    or applicant_confirmed_at is not null
  )
);

create table public.applicant_assessment_scores (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null,
  user_id text not null,
  assessment_component_id uuid not null
    references public.assessment_components(id) on delete restrict,
  grading_scale_id uuid not null
    references public.assessment_scales(id) on delete restrict,
  raw_score text not null check (btrim(raw_score) <> ''),
  numeric_score numeric(10,3) not null,
  foreign key (attempt_id, user_id)
    references public.applicant_assessment_attempts(id, user_id)
    on delete cascade,
  unique (attempt_id, assessment_component_id)
);

comment on column public.user_profiles.curriculum is
  'Deprecated Stage 4: use applicant_secondary_credentials.';
comment on column public.user_profiles.academic_score is
  'Deprecated Stage 4: native results are stored on applicant_secondary_credentials.';
comment on column public.user_profiles.academic_grades is
  'Deprecated Stage 4: use applicant_credential_subjects.';
comment on column public.user_profiles.standardized_test is
  'Deprecated Stage 4: use applicant_assessment_attempts.';
comment on column public.user_profiles.formal_english_cert is
  'Deprecated Stage 4: use applicant_assessment_attempts.';
comment on column public.user_profiles.baseline_gpa is
  'Deprecated Stage 4: UniOS does not calculate a universal GPA.';
comment on column public.user_profiles.strongest_subjects is
  'Deprecated Stage 4: use applicant_credential_subjects.';
comment on column public.user_profiles.diploma_country_code is
  'Deprecated Stage 4: each applicant_secondary_credentials row owns its diploma country.';

-- ---------------------------------------------------------------------------
-- Canonical, qualification-native program requirement leaves
-- ---------------------------------------------------------------------------

alter table public.program_academic_requirements set schema private;
alter table private.program_academic_requirements
  rename to legacy_stage3_program_academic_requirements;
alter table public.program_subject_requirements set schema private;
alter table private.program_subject_requirements
  rename to legacy_stage3_program_subject_requirements;
alter table public.program_language_requirements set schema private;
alter table private.program_language_requirements
  rename to legacy_stage3_program_language_requirements;
alter table public.program_test_requirements set schema private;
alter table private.program_test_requirements
  rename to legacy_stage3_program_test_requirements;

-- The Stage 3 dependency triggers target the legacy leaf shape. The archived
-- rows remain intact, but edits to the private archive must not participate in
-- publication decisions for the canonical model.
drop trigger if exists recheck_program_academic_requirements
  on private.legacy_stage3_program_academic_requirements;
drop trigger if exists recheck_program_subject_requirements
  on private.legacy_stage3_program_subject_requirements;
drop trigger if exists recheck_program_language_requirements
  on private.legacy_stage3_program_language_requirements;
drop trigger if exists recheck_program_test_requirements
  on private.legacy_stage3_program_test_requirements;

revoke all on table
  private.legacy_stage3_program_academic_requirements,
  private.legacy_stage3_program_subject_requirements,
  private.legacy_stage3_program_language_requirements,
  private.legacy_stage3_program_test_requirements
from public, anon, authenticated, service_role;

alter table public.program_requirement_sets
  add column route_code text not null default 'default',
  add column route_label text;

alter table public.program_requirement_sets
  drop constraint program_requirement_sets_identity_key;
alter table public.program_requirement_sets
  add constraint program_requirement_sets_route_code_check
    check (route_code ~ '^[a-z0-9][a-z0-9_-]{0,47}$'),
  add constraint program_requirement_sets_route_identity_key
    unique nulls not distinct (
      program_id,
      qualification_system_id,
      diploma_country_code,
      academic_year_start,
      route_code
    );

create table public.program_academic_requirements (
  id uuid primary key default gen_random_uuid(),
  requirement_set_id uuid not null
    references public.program_requirement_sets(id) on delete cascade,
  requirement_kind text not null
    check (
      requirement_kind in (
        'overall_result',
        'credential_awarded',
        'grade_profile'
      )
    ),
  grading_scale_id uuid
    references public.qualification_grading_scales(id) on delete restrict,
  comparator text not null
    check (
      comparator in ('meets_or_better', 'strictly_better', 'equal', 'pass')
    ),
  threshold_numeric numeric(10,3),
  threshold_grade_band_id uuid
    references public.qualification_grade_bands(id) on delete restrict,
  required_subject_count smallint check (required_subject_count > 0),
  requirement_text text,
  constraint program_academic_requirements_shape_check check (
    (
      requirement_kind = 'overall_result'
      and grading_scale_id is not null
      and comparator <> 'pass'
      and num_nonnulls(threshold_numeric, threshold_grade_band_id) = 1
      and required_subject_count is null
    )
    or (
      requirement_kind = 'credential_awarded'
      and grading_scale_id is null
      and comparator = 'pass'
      and threshold_numeric is null
      and threshold_grade_band_id is null
      and required_subject_count is null
    )
    or (
      requirement_kind = 'grade_profile'
      and grading_scale_id is not null
      and comparator = 'meets_or_better'
      and threshold_numeric is null
      and threshold_grade_band_id is null
      and required_subject_count is not null
    )
  )
);

create table public.program_grade_profile_requirements (
  id uuid primary key default gen_random_uuid(),
  academic_requirement_id uuid not null
    references public.program_academic_requirements(id) on delete cascade,
  position smallint not null check (position > 0),
  minimum_grade_band_id uuid not null
    references public.qualification_grade_bands(id) on delete restrict,
  unique (academic_requirement_id, position)
);

create table public.program_subject_requirement_groups (
  id uuid primary key default gen_random_uuid(),
  requirement_set_id uuid not null
    references public.program_requirement_sets(id) on delete cascade,
  label text,
  operator text not null
    check (operator in ('all', 'any', 'at_least')),
  minimum_satisfied smallint,
  sort_order smallint not null default 0,
  check (
    (operator = 'at_least' and minimum_satisfied is not null and minimum_satisfied > 0)
    or (operator in ('all', 'any') and minimum_satisfied is null)
  )
);

create table public.program_subject_requirements (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null
    references public.program_subject_requirement_groups(id) on delete cascade,
  secondary_subject_id uuid not null
    references public.secondary_subjects(id) on delete restrict,
  subject_level_id uuid
    references public.qualification_subject_levels(id) on delete restrict,
  grading_scale_id uuid not null
    references public.qualification_grading_scales(id) on delete restrict,
  comparator text not null default 'meets_or_better'
    check (comparator in ('meets_or_better', 'strictly_better', 'equal', 'pass')),
  threshold_numeric numeric(10,3),
  threshold_grade_band_id uuid
    references public.qualification_grade_bands(id) on delete restrict,
  requirement_text text,
  check (
    (comparator = 'pass' and threshold_numeric is null and threshold_grade_band_id is null)
    or (
      comparator <> 'pass'
      and num_nonnulls(threshold_numeric, threshold_grade_band_id) = 1
    )
  )
);

create table public.program_assessment_requirement_groups (
  id uuid primary key default gen_random_uuid(),
  requirement_set_id uuid not null
    references public.program_requirement_sets(id) on delete cascade,
  category text not null
    check (category in ('language', 'standardized')),
  language_tag text,
  operator text not null
    check (operator in ('all', 'any', 'at_least')),
  minimum_satisfied smallint,
  label text,
  check (
    (operator = 'at_least' and minimum_satisfied is not null and minimum_satisfied > 0)
    or (operator in ('all', 'any') and minimum_satisfied is null)
  ),
  check (
    (category = 'language' and language_tag is not null)
    or (category = 'standardized' and language_tag is null)
  )
);

create table public.program_assessment_requirements (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null
    references public.program_assessment_requirement_groups(id)
    on delete cascade,
  assessment_definition_id uuid not null
    references public.assessment_definitions(id) on delete restrict,
  grading_scale_id uuid not null
    references public.assessment_scales(id) on delete restrict,
  comparator text not null default 'meets_or_better'
    check (comparator in ('meets_or_better', 'strictly_better', 'equal')),
  threshold_numeric numeric(10,3) not null,
  notes text
);

create table public.program_assessment_component_requirements (
  id uuid primary key default gen_random_uuid(),
  assessment_requirement_id uuid not null
    references public.program_assessment_requirements(id)
    on delete cascade,
  assessment_component_id uuid not null
    references public.assessment_components(id) on delete restrict,
  grading_scale_id uuid not null
    references public.assessment_scales(id) on delete restrict,
  comparator text not null default 'meets_or_better'
    check (comparator in ('meets_or_better', 'strictly_better', 'equal')),
  threshold_numeric numeric(10,3) not null,
  unique (assessment_requirement_id, assessment_component_id)
);

-- ---------------------------------------------------------------------------
-- Cross-table integrity and publication validation
-- ---------------------------------------------------------------------------

create or replace function private.validate_native_grade_reference()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  band_scale_id uuid;
begin
  if tg_table_name = 'assessment_components' then
    select assessment_definition_id into referenced_definition_id
    from public.assessment_scales
    where id = new.grading_scale_id;
    if referenced_definition_id is distinct from
      new.assessment_definition_id
    then
      raise exception
        'Assessment component scale must belong to its definition';
    end if;

  elsif tg_table_name = 'applicant_secondary_credentials' then
    if new.overall_grade_band_id is not null then
      select grading_scale_id into band_scale_id
      from public.qualification_grade_bands
      where id = new.overall_grade_band_id;
      if band_scale_id is distinct from new.overall_grading_scale_id then
        raise exception 'Credential grade band must belong to its grading scale';
      end if;
    end if;
  elsif tg_table_name = 'applicant_credential_subjects' then
    if new.grade_band_id is not null then
      select grading_scale_id into band_scale_id
      from public.qualification_grade_bands
      where id = new.grade_band_id;
      if band_scale_id is distinct from new.grading_scale_id then
        raise exception 'Subject grade band must belong to its grading scale';
      end if;
    end if;
  elsif tg_table_name = 'program_academic_requirements' then
    if new.threshold_grade_band_id is not null then
      select grading_scale_id into band_scale_id
      from public.qualification_grade_bands
      where id = new.threshold_grade_band_id;
      if band_scale_id is distinct from new.grading_scale_id then
        raise exception 'Academic threshold band must belong to its grading scale';
      end if;
    end if;
  elsif tg_table_name = 'program_subject_requirements' then
    if new.threshold_grade_band_id is not null then
      select grading_scale_id into band_scale_id
      from public.qualification_grade_bands
      where id = new.threshold_grade_band_id;
      if band_scale_id is distinct from new.grading_scale_id then
        raise exception 'Subject threshold band must belong to its grading scale';
      end if;
    end if;
  end if;
  return new;
end;
$$;

create trigger validate_applicant_credential_grade_reference
before insert or update on public.applicant_secondary_credentials
for each row execute function private.validate_native_grade_reference();
create trigger validate_applicant_subject_grade_reference
before insert or update on public.applicant_credential_subjects
for each row execute function private.validate_native_grade_reference();
create trigger validate_program_academic_grade_reference
before insert or update on public.program_academic_requirements
for each row execute function private.validate_native_grade_reference();
create trigger validate_program_subject_grade_reference
before insert or update on public.program_subject_requirements
for each row execute function private.validate_native_grade_reference();

create or replace function private.validate_stage4_registry_lineage()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  expected_system_id uuid;
  referenced_system_id uuid;
  expected_definition_id uuid;
  referenced_definition_id uuid;
  expected_scale_id uuid;
  referenced_scale_id uuid;
  expected_category text;
  referenced_category text;
  attempt_status_value text;
  scale_value_type text;
  scale_minimum numeric;
  scale_maximum numeric;
begin
  if tg_table_name = 'applicant_secondary_credentials' then
    if new.overall_grading_scale_id is null then
      if new.overall_numeric_value is not null
        or new.overall_grade_band_id is not null
      then
        raise exception
          'Structured credential results require a native grading scale';
      end if;
      return new;
    end if;

    select
      qualification_system_id,
      value_type,
      numeric_min,
      numeric_max
    into
      referenced_system_id,
      scale_value_type,
      scale_minimum,
      scale_maximum
    from public.qualification_grading_scales
    where id = new.overall_grading_scale_id;

    if new.claimed_qualification_system_id is null
      or referenced_system_id is distinct from
        new.claimed_qualification_system_id
    then
      raise exception
        'Credential grading scale must belong to the selected qualification';
    end if;

    if new.overall_numeric_value is not null
      and (
        scale_value_type <> 'numeric'
        or new.overall_numeric_value < scale_minimum
        or new.overall_numeric_value > scale_maximum
      )
    then
      raise exception 'Credential result is outside its native grading scale';
    end if;

  elsif tg_table_name = 'applicant_credential_subjects' then
    select claimed_qualification_system_id into expected_system_id
    from public.applicant_secondary_credentials
    where id = new.credential_id and user_id = new.user_id;

    if new.grading_scale_id is null then
      if new.numeric_grade is not null or new.grade_band_id is not null then
        raise exception
          'Structured subject results require a native grading scale';
      end if;
    else
      select
        qualification_system_id,
        value_type,
        numeric_min,
        numeric_max
      into
        referenced_system_id,
        scale_value_type,
        scale_minimum,
        scale_maximum
      from public.qualification_grading_scales
      where id = new.grading_scale_id;

      if expected_system_id is null
        or referenced_system_id is distinct from expected_system_id
      then
        raise exception
          'Subject grading scale must belong to the credential qualification';
      end if;

      if new.numeric_grade is not null
        and (
          scale_value_type <> 'numeric'
          or new.numeric_grade < scale_minimum
          or new.numeric_grade > scale_maximum
        )
      then
        raise exception 'Subject result is outside its native grading scale';
      end if;
    end if;

    if new.subject_level_id is not null then
      select qualification_system_id into referenced_system_id
      from public.qualification_subject_levels
      where id = new.subject_level_id;
      if expected_system_id is null
        or referenced_system_id is distinct from expected_system_id
      then
        raise exception
          'Subject level must belong to the credential qualification';
      end if;
    end if;

  elsif tg_table_name = 'applicant_assessment_attempts' then
    if new.assessment_definition_id is null then
      if new.grading_scale_id is not null then
        raise exception 'Unknown assessments cannot claim a registry scale';
      end if;
      return new;
    end if;

    select category into referenced_category
    from public.assessment_definitions
    where id = new.assessment_definition_id;
    if referenced_category is distinct from new.category then
      raise exception 'Assessment category does not match its definition';
    end if;

    if new.grading_scale_id is null then
      if new.overall_numeric_score is not null then
        raise exception 'Structured assessment scores require a native scale';
      end if;
    else
      select
        assessment_definition_id,
        numeric_min,
        numeric_max
      into
        referenced_definition_id,
        scale_minimum,
        scale_maximum
      from public.assessment_scales
      where id = new.grading_scale_id;
      if referenced_definition_id is distinct from
        new.assessment_definition_id
      then
        raise exception
          'Assessment scale must belong to its assessment definition';
      end if;
      if new.overall_numeric_score is not null
        and (
          new.overall_numeric_score < scale_minimum
          or new.overall_numeric_score > scale_maximum
        )
      then
        raise exception 'Assessment score is outside its native scale';
      end if;
    end if;

  elsif tg_table_name = 'applicant_assessment_scores' then
    select assessment_definition_id, attempt_status
    into expected_definition_id, attempt_status_value
    from public.applicant_assessment_attempts
    where id = new.attempt_id and user_id = new.user_id;

    if attempt_status_value <> 'completed' then
      raise exception 'Planned assessments cannot contain component scores';
    end if;

    select assessment_definition_id, grading_scale_id
    into referenced_definition_id, expected_scale_id
    from public.assessment_components
    where id = new.assessment_component_id;

    if expected_definition_id is null
      or referenced_definition_id is distinct from expected_definition_id
      or new.grading_scale_id is distinct from expected_scale_id
    then
      raise exception
        'Assessment component must belong to the attempt and its native scale';
    end if;

    select numeric_min, numeric_max
    into scale_minimum, scale_maximum
    from public.assessment_scales
    where id = new.grading_scale_id;
    if new.numeric_score < scale_minimum
      or new.numeric_score > scale_maximum
    then
      raise exception 'Assessment component score is outside its native scale';
    end if;

  elsif tg_table_name = 'program_academic_requirements' then
    select qualification_system_id into expected_system_id
    from public.program_requirement_sets
    where id = new.requirement_set_id;

    if new.grading_scale_id is not null then
      select
        qualification_system_id,
        value_type,
        numeric_min,
        numeric_max
      into
        referenced_system_id,
        scale_value_type,
        scale_minimum,
        scale_maximum
      from public.qualification_grading_scales
      where id = new.grading_scale_id;
      if referenced_system_id is distinct from expected_system_id then
        raise exception
          'Academic requirement scale must belong to its qualification route';
      end if;
      if new.threshold_numeric is not null
        and (
          scale_value_type <> 'numeric'
          or new.threshold_numeric < scale_minimum
          or new.threshold_numeric > scale_maximum
        )
      then
        raise exception
          'Academic threshold is outside its native grading scale';
      end if;
    end if;

  elsif tg_table_name = 'program_grade_profile_requirements' then
    select grading_scale_id into expected_scale_id
    from public.program_academic_requirements
    where id = new.academic_requirement_id;
    select grading_scale_id into referenced_scale_id
    from public.qualification_grade_bands
    where id = new.minimum_grade_band_id;
    if referenced_scale_id is distinct from expected_scale_id then
      raise exception
        'Grade-profile bands must belong to the academic requirement scale';
    end if;

  elsif tg_table_name = 'program_subject_requirements' then
    select program_requirement_sets.qualification_system_id
    into expected_system_id
    from public.program_subject_requirement_groups
    join public.program_requirement_sets
      on program_requirement_sets.id =
        program_subject_requirement_groups.requirement_set_id
    where program_subject_requirement_groups.id = new.group_id;

    select
      qualification_system_id,
      value_type,
      numeric_min,
      numeric_max
    into
      referenced_system_id,
      scale_value_type,
      scale_minimum,
      scale_maximum
    from public.qualification_grading_scales
    where id = new.grading_scale_id;
    if referenced_system_id is distinct from expected_system_id then
      raise exception
        'Subject requirement scale must belong to its qualification route';
    end if;
    if new.threshold_numeric is not null
      and (
        scale_value_type <> 'numeric'
        or new.threshold_numeric < scale_minimum
        or new.threshold_numeric > scale_maximum
      )
    then
      raise exception
        'Subject threshold is outside its native grading scale';
    end if;

    if new.subject_level_id is not null then
      select qualification_system_id into referenced_system_id
      from public.qualification_subject_levels
      where id = new.subject_level_id;
      if referenced_system_id is distinct from expected_system_id then
        raise exception
          'Required subject level must belong to its qualification route';
      end if;
    end if;

  elsif tg_table_name = 'program_assessment_requirements' then
    select category into expected_category
    from public.program_assessment_requirement_groups
    where id = new.group_id;
    select category into referenced_category
    from public.assessment_definitions
    where id = new.assessment_definition_id;
    select assessment_definition_id, numeric_min, numeric_max
    into referenced_definition_id, scale_minimum, scale_maximum
    from public.assessment_scales
    where id = new.grading_scale_id;
    if referenced_category is distinct from expected_category
      or referenced_definition_id is distinct from
        new.assessment_definition_id
    then
      raise exception
        'Assessment requirement must use a definition and native scale in its category';
    end if;
    if new.threshold_numeric < scale_minimum
      or new.threshold_numeric > scale_maximum
    then
      raise exception 'Assessment threshold is outside its native scale';
    end if;

  elsif tg_table_name = 'program_assessment_component_requirements' then
    select
      assessment_definition_id,
      grading_scale_id
    into
      expected_definition_id,
      expected_scale_id
    from public.program_assessment_requirements
    where id = new.assessment_requirement_id;
    select
      assessment_definition_id,
      grading_scale_id
    into
      referenced_definition_id,
      referenced_scale_id
    from public.assessment_components
    where id = new.assessment_component_id;
    if referenced_definition_id is distinct from expected_definition_id
      or new.grading_scale_id is distinct from referenced_scale_id
      or expected_scale_id is null
    then
      raise exception
        'Assessment component requirement must use its component native scale';
    end if;
    select numeric_min, numeric_max
    into scale_minimum, scale_maximum
    from public.assessment_scales
    where id = new.grading_scale_id;
    if new.threshold_numeric < scale_minimum
      or new.threshold_numeric > scale_maximum
    then
      raise exception
        'Assessment component threshold is outside its native scale';
    end if;
  end if;

  return new;
end;
$$;

create trigger validate_assessment_component_lineage
before insert or update on public.assessment_components
for each row execute function private.validate_stage4_registry_lineage();
create trigger validate_applicant_credential_lineage
before insert or update on public.applicant_secondary_credentials
for each row execute function private.validate_stage4_registry_lineage();
create trigger validate_applicant_subject_lineage
before insert or update on public.applicant_credential_subjects
for each row execute function private.validate_stage4_registry_lineage();
create trigger validate_applicant_assessment_lineage
before insert or update on public.applicant_assessment_attempts
for each row execute function private.validate_stage4_registry_lineage();
create trigger validate_applicant_assessment_score_lineage
before insert or update on public.applicant_assessment_scores
for each row execute function private.validate_stage4_registry_lineage();
create trigger validate_program_academic_lineage
before insert or update on public.program_academic_requirements
for each row execute function private.validate_stage4_registry_lineage();
create trigger validate_program_grade_profile_lineage
before insert or update on public.program_grade_profile_requirements
for each row execute function private.validate_stage4_registry_lineage();
create trigger validate_program_subject_lineage
before insert or update on public.program_subject_requirements
for each row execute function private.validate_stage4_registry_lineage();
create trigger validate_program_assessment_lineage
before insert or update on public.program_assessment_requirements
for each row execute function private.validate_stage4_registry_lineage();
create trigger validate_program_assessment_component_lineage
before insert or update on public.program_assessment_component_requirements
for each row execute function private.validate_stage4_registry_lineage();

create or replace function private.protect_ai_credential_mapping()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  credential_record public.applicant_secondary_credentials%rowtype;
  alias_system_id uuid;
  alias_country_code text;
begin
  select * into credential_record
  from public.applicant_secondary_credentials
  where id = new.credential_id and user_id = new.user_id;

  if credential_record.capture_method = 'ai_extracted'
    and new.review_state <> 'needs_review'
  then
    raise exception 'AI-extracted credentials require human review';
  end if;

  if new.mapping_method = 'exact_registry_selection' then
    if credential_record.claimed_qualification_system_id is distinct from
      new.qualification_system_id
    then
      raise exception
        'Exact mappings must match the applicant registry selection';
    end if;
  elsif new.mapping_method = 'official_alias' then
    select qualification_system_id, diploma_country_code
    into alias_system_id, alias_country_code
    from public.qualification_aliases
    where id = new.source_alias_id;
    if alias_system_id is distinct from new.qualification_system_id
      or (
        alias_country_code is not null
        and alias_country_code is distinct from
          credential_record.diploma_country_code
      )
    then
      raise exception
        'Alias mapping must use a country-applicable alias for the qualification';
    end if;
  end if;

  if new.qualification_system_id is not null
    and not exists (
      select 1
      from public.qualification_systems
      where id = new.qualification_system_id
        and is_active
        and verification_status = 'verified'
    )
  then
    raise exception 'Credential mappings require an active verified registry entry';
  end if;

  return new;
end;
$$;

create trigger protect_ai_credential_mapping
before insert or update on public.applicant_credential_mappings
for each row execute function private.protect_ai_credential_mapping();

create or replace function private.assert_qualification_publishable(
  qualification_uuid uuid
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  qualification_record public.qualification_systems%rowtype;
begin
  select * into qualification_record
  from public.qualification_systems
  where id = qualification_uuid;

  if not found then
    raise exception 'Qualification % does not exist', qualification_uuid;
  end if;

  if qualification_record.verification_status <> 'verified'
    or not qualification_record.is_active
  then
    return;
  end if;

  if qualification_record.awarding_body_id is null
    or qualification_record.primary_source_id is null
    or qualification_record.passing_standard_kind is null
    or qualification_record.passing_standard_text is null
    or qualification_record.last_verified_at is null
  then
    raise exception 'Verified qualification % lacks identity or passing evidence',
      qualification_uuid;
  end if;

  if not exists (
    select 1
    from public.qualification_sources
    where id = qualification_record.primary_source_id
      and is_official
      and verification_status = 'verified'
  ) then
    raise exception 'Verified qualification % requires an official source',
      qualification_uuid;
  end if;

  if not exists (
    select 1
    from public.awarding_bodies
    join public.qualification_sources
      on qualification_sources.id = awarding_bodies.source_id
    where awarding_bodies.id = qualification_record.awarding_body_id
      and awarding_bodies.verification_status = 'verified'
      and qualification_sources.is_official
      and qualification_sources.verification_status = 'verified'
  ) then
    raise exception 'Verified qualification % requires a verified awarding body',
      qualification_uuid;
  end if;

  if not exists (
    select 1
    from public.qualification_grading_scales
    join public.qualification_sources
      on qualification_sources.id =
        qualification_grading_scales.source_id
    where qualification_grading_scales.qualification_system_id =
        qualification_uuid
      and qualification_grading_scales.verification_status = 'verified'
      and qualification_sources.is_official
      and qualification_sources.verification_status = 'verified'
  ) then
    raise exception 'Verified qualification % requires a sourced grading scale',
      qualification_uuid;
  end if;
end;
$$;

create or replace function private.validate_qualification_promotion()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform private.assert_qualification_publishable(new.id);
  return new;
end;
$$;

create constraint trigger validate_qualification_promotion
after insert or update of verification_status, is_active
on public.qualification_systems
deferrable initially deferred
for each row execute function private.validate_qualification_promotion();

-- Replace Stage 3's legacy-leaf requirement assertion while preserving every
-- other source-backed publication condition.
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
  select * into program_record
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
    raise exception 'Public program % requires official program identity evidence',
      program_uuid;
  end if;

  if not exists (
    select 1 from public.program_subjects
    where program_id = program_uuid and is_primary
  ) or not private.has_official_evidence(
    target_program_id => program_uuid,
    target_claim_type => 'subject_classification'
  ) then
    raise exception 'Public program % requires a sourced canonical subject',
      program_uuid;
  end if;

  if not exists (
    select 1 from public.program_teaching_languages
    where program_id = program_uuid
  ) or not private.has_official_evidence(
    target_program_id => program_uuid,
    target_claim_type => 'teaching_language'
  ) then
    raise exception 'Public program % requires sourced teaching languages',
      program_uuid;
  end if;

  if not exists (
    select 1 from public.catalog_verification_events
    where program_id = program_uuid and outcome = 'verified'
  ) then
    raise exception 'Public program % requires verification history',
      program_uuid;
  end if;

  if effective_status = 'discovery_only' then
    return;
  end if;

  if program_record.official_application_url is null
    or not private.has_official_evidence(
      target_program_id => program_uuid,
      target_claim_type => 'application'
    )
  then
    raise exception 'Matchable program % requires official application evidence',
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
    raise exception 'Matchable program % requires a sourced active offering',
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
      and program_intakes.application_status in ('upcoming', 'open', 'rolling')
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
        select 1 from public.program_cost_items
        where program_cost_items.cost_period_id = program_cost_periods.id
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
    join public.qualification_systems
      on qualification_systems.id =
        program_requirement_sets.qualification_system_id
    where program_requirement_sets.program_id = program_uuid
      and program_requirement_sets.is_active
      and qualification_systems.is_active
      and qualification_systems.verification_status = 'verified'
      and exists (
        select 1 from public.program_academic_requirements
        where program_academic_requirements.requirement_set_id =
          program_requirement_sets.id
      )
      and not exists (
        select 1
        from public.program_academic_requirements
        left join public.qualification_grading_scales
          on qualification_grading_scales.id =
            program_academic_requirements.grading_scale_id
        left join public.qualification_sources
          on qualification_sources.id =
            qualification_grading_scales.source_id
        where program_academic_requirements.requirement_set_id =
            program_requirement_sets.id
          and (
            (
              program_academic_requirements.requirement_kind in (
                'overall_result',
                'grade_profile'
              )
              and (
                qualification_grading_scales.id is null
                or qualification_grading_scales.qualification_system_id
                  <> program_requirement_sets.qualification_system_id
                or qualification_grading_scales.verification_status
                  <> 'verified'
                or qualification_sources.verification_status <> 'verified'
                or not qualification_sources.is_official
              )
            )
            or (
              program_academic_requirements.requirement_kind =
                'credential_awarded'
              and not (
                (
                  qualification_systems.passing_standard_kind = 'numeric'
                  and exists (
                    select 1
                    from public.qualification_grading_scales as pass_scale
                    join public.qualification_sources as pass_source
                      on pass_source.id = pass_scale.source_id
                    where pass_scale.qualification_system_id =
                        program_requirement_sets.qualification_system_id
                      and pass_scale.applies_to in ('overall', 'both')
                      and pass_scale.value_type = 'numeric'
                      and pass_scale.passing_numeric is not null
                      and pass_scale.verification_status = 'verified'
                      and pass_source.is_official
                      and pass_source.verification_status = 'verified'
                  )
                )
                or (
                  qualification_systems.passing_standard_kind = 'grade_band'
                  and exists (
                    select 1
                    from public.qualification_grading_scales as pass_scale
                    join public.qualification_sources as pass_source
                      on pass_source.id = pass_scale.source_id
                    where pass_scale.qualification_system_id =
                        program_requirement_sets.qualification_system_id
                      and pass_scale.applies_to in ('overall', 'both')
                      and pass_scale.value_type in ('ordinal', 'pass_fail')
                      and pass_scale.verification_status = 'verified'
                      and pass_source.is_official
                      and pass_source.verification_status = 'verified'
                      and exists (
                        select 1
                        from public.qualification_grade_bands
                        where grading_scale_id = pass_scale.id
                          and is_passing
                      )
                      and exists (
                        select 1
                        from public.qualification_grade_bands
                        where grading_scale_id = pass_scale.id
                          and not is_passing
                      )
                  )
                )
              )
            )
            or (
              program_academic_requirements.requirement_kind = 'grade_profile'
              and (
                select count(*)
                from public.program_grade_profile_requirements
                where academic_requirement_id =
                  program_academic_requirements.id
              ) <> program_academic_requirements.required_subject_count
            )
          )
      )
      and (
        program_requirement_sets.subject_rule = 'none'
        or (
          exists (
            select 1 from public.program_subject_requirement_groups
            where requirement_set_id = program_requirement_sets.id
          )
          and not exists (
            select 1
            from public.program_subject_requirement_groups
            where requirement_set_id = program_requirement_sets.id
              and (
                not exists (
                  select 1 from public.program_subject_requirements
                  where group_id = program_subject_requirement_groups.id
                )
                or (
                  operator = 'at_least'
                  and minimum_satisfied > (
                    select count(*)
                    from public.program_subject_requirements
                    where group_id = program_subject_requirement_groups.id
                  )
                )
              )
          )
        )
      )
      and (
        program_requirement_sets.language_rule = 'none'
        or (
          exists (
            select 1 from public.program_assessment_requirement_groups
            where requirement_set_id = program_requirement_sets.id
              and category = 'language'
          )
          and not exists (
            select 1
            from public.program_assessment_requirement_groups
            where requirement_set_id = program_requirement_sets.id
              and category = 'language'
              and (
                not exists (
                  select 1 from public.program_assessment_requirements
                  where group_id =
                    program_assessment_requirement_groups.id
                )
                or (
                  operator = 'at_least'
                  and minimum_satisfied > (
                    select count(*)
                    from public.program_assessment_requirements
                    where group_id =
                      program_assessment_requirement_groups.id
                  )
                )
              )
          )
        )
      )
      and (
        program_requirement_sets.test_rule = 'none'
        or (
          exists (
            select 1 from public.program_assessment_requirement_groups
            where requirement_set_id = program_requirement_sets.id
              and category = 'standardized'
          )
          and not exists (
            select 1
            from public.program_assessment_requirement_groups
            where requirement_set_id = program_requirement_sets.id
              and category = 'standardized'
              and (
                not exists (
                  select 1 from public.program_assessment_requirements
                  where group_id =
                    program_assessment_requirement_groups.id
                )
                or (
                  operator = 'at_least'
                  and minimum_satisfied > (
                    select count(*)
                    from public.program_assessment_requirements
                    where group_id =
                      program_assessment_requirement_groups.id
                  )
                )
              )
          )
        )
      )
      and (
        program_requirement_sets.residency_scope = 'global'
        or exists (
          select 1 from public.program_requirement_residencies
          where requirement_set_id = program_requirement_sets.id
        )
      )
      and private.has_official_evidence(
        target_requirement_set_id => program_requirement_sets.id,
        target_claim_type => 'admissions'
      )
      and exists (
        select 1 from public.catalog_verification_events
        where requirement_set_id = program_requirement_sets.id
          and outcome = 'verified'
      )
  ) then
    raise exception
      'Matchable program % requires a complete sourced native-scale qualification route',
      program_uuid;
  end if;
end;
$$;

create or replace function private.recheck_stage4_requirement_dependency()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  target_requirement_set_id uuid;
  target_parent_id uuid;
  target_program_id uuid;
begin
  if tg_table_name = 'program_academic_requirements' then
    target_requirement_set_id :=
      case when tg_op = 'DELETE'
        then old.requirement_set_id else new.requirement_set_id end;
  elsif tg_table_name = 'program_grade_profile_requirements' then
    target_parent_id :=
      case when tg_op = 'DELETE'
        then old.academic_requirement_id else new.academic_requirement_id end;
    select requirement_set_id into target_requirement_set_id
    from public.program_academic_requirements
    where id = target_parent_id;
  elsif tg_table_name in (
    'program_subject_requirement_groups',
    'program_assessment_requirement_groups'
  ) then
    target_requirement_set_id :=
      case when tg_op = 'DELETE'
        then old.requirement_set_id else new.requirement_set_id end;
  elsif tg_table_name = 'program_subject_requirements' then
    target_parent_id :=
      case when tg_op = 'DELETE' then old.group_id else new.group_id end;
    select requirement_set_id into target_requirement_set_id
    from public.program_subject_requirement_groups
    where id = target_parent_id;
  elsif tg_table_name = 'program_assessment_requirements' then
    target_parent_id :=
      case when tg_op = 'DELETE' then old.group_id else new.group_id end;
    select requirement_set_id into target_requirement_set_id
    from public.program_assessment_requirement_groups
    where id = target_parent_id;
  elsif tg_table_name = 'program_assessment_component_requirements' then
    target_parent_id :=
      case when tg_op = 'DELETE'
        then old.assessment_requirement_id
        else new.assessment_requirement_id
      end;
    select program_assessment_requirement_groups.requirement_set_id
    into target_requirement_set_id
    from public.program_assessment_requirements
    join public.program_assessment_requirement_groups
      on program_assessment_requirement_groups.id =
        program_assessment_requirements.group_id
    where program_assessment_requirements.id = target_parent_id;
  end if;

  if target_requirement_set_id is null then
    return null;
  end if;

  select program_id into target_program_id
  from public.program_requirement_sets
  where id = target_requirement_set_id;

  if exists (
    select 1
    from public.programs
    where id = target_program_id
      and catalog_status = 'verified_matchable'
  ) then
    perform private.assert_program_publishable(target_program_id);
  end if;

  return null;
end;
$$;

create constraint trigger recheck_stage4_program_academic_requirements
after insert or update or delete on public.program_academic_requirements
deferrable initially deferred
for each row execute function private.recheck_stage4_requirement_dependency();
create constraint trigger recheck_stage4_program_grade_profiles
after insert or update or delete on public.program_grade_profile_requirements
deferrable initially deferred
for each row execute function private.recheck_stage4_requirement_dependency();
create constraint trigger recheck_stage4_program_subject_groups
after insert or update or delete on public.program_subject_requirement_groups
deferrable initially deferred
for each row execute function private.recheck_stage4_requirement_dependency();
create constraint trigger recheck_stage4_program_subject_requirements
after insert or update or delete on public.program_subject_requirements
deferrable initially deferred
for each row execute function private.recheck_stage4_requirement_dependency();
create constraint trigger recheck_stage4_program_assessment_groups
after insert or update or delete on public.program_assessment_requirement_groups
deferrable initially deferred
for each row execute function private.recheck_stage4_requirement_dependency();
create constraint trigger recheck_stage4_program_assessment_requirements
after insert or update or delete on public.program_assessment_requirements
deferrable initially deferred
for each row execute function private.recheck_stage4_requirement_dependency();
create constraint trigger recheck_stage4_program_assessment_components
after insert or update or delete
on public.program_assessment_component_requirements
deferrable initially deferred
for each row execute function private.recheck_stage4_requirement_dependency();

-- ---------------------------------------------------------------------------
-- Reference fixtures: official facts only, no grade conversion
-- ---------------------------------------------------------------------------

insert into public.qualification_sources (
  canonical_url, title, publisher, jurisdiction_country_code,
  last_checked_at, is_official, verification_status
)
values
  ('https://ibo.org/programmes/diploma-programme/assessment-and-exams/', 'Diploma Programme assessment and exams', 'International Baccalaureate Organization', null, '2026-07-25T00:00:00Z', true, 'verified'),
  ('https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-advanced/cambridge-international-as-and-a-levels/qualification/', 'Cambridge International AS & A Level qualification', 'Cambridge University Press & Assessment', 'GB', '2026-07-25T00:00:00Z', true, 'verified'),
  ('https://www.kmk.org/themen/allgemeinbildende-schulen/bildungswege-und-abschluesse/sekundarstufe-ii-gymnasiale-oberstufe-und-abitur.html', 'Gymnasiale Oberstufe und Abitur', 'Kultusministerkonferenz', 'DE', '2026-07-25T00:00:00Z', true, 'verified'),
  ('https://www.education.gouv.fr/reussir-au-lycee/le-baccalaureat-general-10457', 'Le baccalauréat général', 'Ministère de l’Éducation nationale', 'FR', '2026-07-25T00:00:00Z', true, 'verified'),
  ('https://www.edu.gov.qa/en/Content/QatariSecondaryCertificate', 'Qatari Secondary Certificate', 'Ministry of Education and Higher Education Qatar', 'QA', '2026-07-25T00:00:00Z', true, 'verified'),
  ('https://waecgh.org/2024/03/27/press-statement-on-the-registration-of-candidates/', 'WASSCE for School Candidates', 'West African Examinations Council', 'GH', '2026-07-25T00:00:00Z', true, 'verified'),
  ('https://rec.gov.bt/download/56/curriculum-frameworks/5912/national-student-learning-assessment-framework-revised-2023.pdf', 'National Student-learning Assessment Framework', 'Bhutan Department of School Education', 'BT', '2026-07-25T00:00:00Z', true, 'verified'),
  ('https://ielts.org/organisations/ielts-scoring-in-detail', 'IELTS scoring in detail', 'IELTS', null, '2026-07-25T00:00:00Z', true, 'verified'),
  ('https://www.ets.org/toefl/test-takers/ibt/scores/understand-scores.html', 'Understanding TOEFL iBT scores', 'Educational Testing Service', 'US', '2026-07-25T00:00:00Z', true, 'verified'),
  ('https://satsuite.collegeboard.org/sat/scores/understanding-scores', 'Understanding SAT scores', 'College Board', 'US', '2026-07-25T00:00:00Z', true, 'verified'),
  ('https://www.act.org/content/act/en/products-and-services/the-act/scores/understanding-your-scores.html', 'Understanding ACT scores', 'ACT', 'US', '2026-07-25T00:00:00Z', true, 'verified')
on conflict (canonical_url) do update
set
  title = excluded.title,
  publisher = excluded.publisher,
  jurisdiction_country_code = excluded.jurisdiction_country_code,
  last_checked_at = excluded.last_checked_at,
  is_official = excluded.is_official,
  verification_status = excluded.verification_status;

insert into public.awarding_bodies (
  code, canonical_name, country_code, is_global, official_website_url,
  source_id, verification_status, last_verified_at
)
values
  ('IBO', 'International Baccalaureate Organization', null, true, 'https://ibo.org/', (select id from public.qualification_sources where canonical_url = 'https://ibo.org/programmes/diploma-programme/assessment-and-exams/'), 'verified', '2026-07-25T00:00:00Z'),
  ('CAMBRIDGE_INTL', 'Cambridge International Education', null, true, 'https://www.cambridgeinternational.org/', (select id from public.qualification_sources where canonical_url like 'https://www.cambridgeinternational.org/programmes-and-qualifications/%'), 'verified', '2026-07-25T00:00:00Z'),
  ('KMK_DE', 'Standing Conference of the Ministers of Education and Cultural Affairs', 'DE', false, 'https://www.kmk.org/', (select id from public.qualification_sources where publisher = 'Kultusministerkonferenz'), 'verified', '2026-07-25T00:00:00Z'),
  ('EDU_FR', 'Ministère de l’Éducation nationale', 'FR', false, 'https://www.education.gouv.fr/', (select id from public.qualification_sources where publisher = 'Ministère de l’Éducation nationale'), 'verified', '2026-07-25T00:00:00Z'),
  ('MOEHE_QA', 'Ministry of Education and Higher Education Qatar', 'QA', false, 'https://www.edu.gov.qa/', (select id from public.qualification_sources where publisher = 'Ministry of Education and Higher Education Qatar'), 'verified', '2026-07-25T00:00:00Z'),
  ('WAEC_GH', 'West African Examinations Council', 'GH', false, 'https://waecgh.org/', (select id from public.qualification_sources where publisher = 'West African Examinations Council'), 'verified', '2026-07-25T00:00:00Z'),
  ('DSE_BT', 'Bhutan Department of School Education', 'BT', false, 'https://rec.gov.bt/', (select id from public.qualification_sources where publisher = 'Bhutan Department of School Education'), 'verified', '2026-07-25T00:00:00Z')
on conflict (code) do update
set
  canonical_name = excluded.canonical_name,
  country_code = excluded.country_code,
  is_global = excluded.is_global,
  official_website_url = excluded.official_website_url,
  source_id = excluded.source_id,
  verification_status = excluded.verification_status,
  last_verified_at = excluded.last_verified_at;

update public.qualification_systems
set is_active = false, verification_status = 'archived'
where code in ('US_HIGH_SCHOOL', 'NATIONAL_OTHER');

insert into public.qualification_systems (
  code, name, diploma_country_code, is_global, is_active, source_url,
  awarding_body_id, primary_source_id, verification_status,
  passing_standard_kind, passing_standard_text, last_verified_at
)
values
  ('IB_DIPLOMA', 'International Baccalaureate Diploma', null, true, false, 'https://ibo.org/programmes/diploma-programme/assessment-and-exams/', (select id from public.awarding_bodies where code = 'IBO'), (select id from public.qualification_sources where publisher = 'International Baccalaureate Organization'), 'draft', 'described', 'The Diploma requires at least 24 points together with the other published Diploma award conditions; points alone are not treated as proof of award.', '2026-07-25T00:00:00Z'),
  ('GB_A_LEVELS', 'Cambridge International A Levels', null, true, false, 'https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-advanced/cambridge-international-as-and-a-levels/qualification/', (select id from public.awarding_bodies where code = 'CAMBRIDGE_INTL'), (select id from public.qualification_sources where publisher = 'Cambridge University Press & Assessment'), 'draft', 'grade_band', 'A Level subjects are reported from A* to E; U is ungraded. Program entry is evaluated as a native subject-grade profile.', '2026-07-25T00:00:00Z'),
  ('DE_ABITUR', 'German Abitur', 'DE', false, false, 'https://www.kmk.org/themen/allgemeinbildende-schulen/bildungswege-und-abschluesse/sekundarstufe-ii-gymnasiale-oberstufe-und-abitur.html', (select id from public.awarding_bodies where code = 'KMK_DE'), (select id from public.qualification_sources where publisher = 'Kultusministerkonferenz'), 'draft', 'numeric', 'The overall Abitur grade uses a lower-is-better native scale; 4.0 is the passing boundary.', '2026-07-25T00:00:00Z'),
  ('FR_BACCALAUREAT', 'French Baccalauréat général', 'FR', false, false, 'https://www.education.gouv.fr/reussir-au-lycee/le-baccalaureat-general-10457', (select id from public.awarding_bodies where code = 'EDU_FR'), (select id from public.qualification_sources where publisher = 'Ministère de l’Éducation nationale'), 'draft', 'numeric', 'The Baccalauréat is awarded from an overall average of 10 out of 20.', '2026-07-25T00:00:00Z'),
  ('QA_SECONDARY', 'Qatari Secondary School Certificate', 'QA', false, false, 'https://www.edu.gov.qa/en/Content/QatariSecondaryCertificate', (select id from public.awarding_bodies where code = 'MOEHE_QA'), (select id from public.qualification_sources where publisher = 'Ministry of Education and Higher Education Qatar'), 'draft', 'described', 'Award conditions depend on the official track and assessment rules; UniOS does not infer a universal cutoff.', '2026-07-25T00:00:00Z'),
  ('GH_WASSCE', 'Ghana WASSCE for School Candidates', 'GH', false, false, 'https://waecgh.org/2024/03/27/press-statement-on-the-registration-of-candidates/', (select id from public.awarding_bodies where code = 'WAEC_GH'), (select id from public.qualification_sources where publisher = 'West African Examinations Council'), 'draft', 'described', 'Results are awarded by subject on the A1–F9 scale; admissions profiles must state required subjects and grades explicitly.', '2026-07-25T00:00:00Z'),
  ('BT_CLASS_XII', 'Bhutan Class XII Certificate', 'BT', false, false, 'https://rec.gov.bt/download/56/curriculum-frameworks/5912/national-student-learning-assessment-framework-revised-2023.pdf', (select id from public.awarding_bodies where code = 'DSE_BT'), (select id from public.qualification_sources where publisher = 'Bhutan Department of School Education'), 'draft', 'numeric', 'The national assessment framework identifies 40 percent as the Class XII pass threshold, subject to applicable stream and course criteria.', '2026-07-25T00:00:00Z')
on conflict (code) do update
set
  name = excluded.name,
  diploma_country_code = excluded.diploma_country_code,
  is_global = excluded.is_global,
  is_active = false,
  source_url = excluded.source_url,
  awarding_body_id = excluded.awarding_body_id,
  primary_source_id = excluded.primary_source_id,
  verification_status = 'draft',
  passing_standard_kind = excluded.passing_standard_kind,
  passing_standard_text = excluded.passing_standard_text,
  last_verified_at = excluded.last_verified_at;

insert into public.qualification_grading_scales (
  qualification_system_id, code, name, applies_to, value_type, direction,
  numeric_min, numeric_max, passing_numeric, source_id,
  verification_status, last_verified_at
)
values
  ((select id from public.qualification_systems where code = 'IB_DIPLOMA'), 'IB_TOTAL', 'IB Diploma total points', 'overall', 'numeric', 'higher_is_better', 0, 45, null, (select primary_source_id from public.qualification_systems where code = 'IB_DIPLOMA'), 'verified', '2026-07-25T00:00:00Z'),
  ((select id from public.qualification_systems where code = 'IB_DIPLOMA'), 'IB_SUBJECT', 'IB subject grade', 'subject', 'numeric', 'higher_is_better', 1, 7, null, (select primary_source_id from public.qualification_systems where code = 'IB_DIPLOMA'), 'verified', '2026-07-25T00:00:00Z'),
  ((select id from public.qualification_systems where code = 'GB_A_LEVELS'), 'CAMBRIDGE_A_LEVEL', 'Cambridge International A Level grade', 'subject', 'ordinal', 'ordered_labels', null, null, null, (select primary_source_id from public.qualification_systems where code = 'GB_A_LEVELS'), 'verified', '2026-07-25T00:00:00Z'),
  ((select id from public.qualification_systems where code = 'DE_ABITUR'), 'ABITUR_OVERALL', 'Abitur overall grade', 'overall', 'numeric', 'lower_is_better', 1, 6, 4, (select primary_source_id from public.qualification_systems where code = 'DE_ABITUR'), 'verified', '2026-07-25T00:00:00Z'),
  ((select id from public.qualification_systems where code = 'FR_BACCALAUREAT'), 'BAC_20', 'Baccalauréat average out of 20', 'both', 'numeric', 'higher_is_better', 0, 20, 10, (select primary_source_id from public.qualification_systems where code = 'FR_BACCALAUREAT'), 'verified', '2026-07-25T00:00:00Z'),
  ((select id from public.qualification_systems where code = 'QA_SECONDARY'), 'QA_PERCENT', 'Qatari certificate percentage', 'both', 'numeric', 'higher_is_better', 0, 100, null, (select primary_source_id from public.qualification_systems where code = 'QA_SECONDARY'), 'verified', '2026-07-25T00:00:00Z'),
  ((select id from public.qualification_systems where code = 'GH_WASSCE'), 'WASSCE_GRADE', 'WASSCE subject grade', 'subject', 'ordinal', 'ordered_labels', null, null, null, (select primary_source_id from public.qualification_systems where code = 'GH_WASSCE'), 'verified', '2026-07-25T00:00:00Z'),
  ((select id from public.qualification_systems where code = 'BT_CLASS_XII'), 'BT_PERCENT', 'Bhutan Class XII percentage', 'both', 'numeric', 'higher_is_better', 0, 100, 40, (select primary_source_id from public.qualification_systems where code = 'BT_CLASS_XII'), 'verified', '2026-07-25T00:00:00Z')
on conflict (qualification_system_id, code) do update
set
  name = excluded.name,
  applies_to = excluded.applies_to,
  value_type = excluded.value_type,
  direction = excluded.direction,
  numeric_min = excluded.numeric_min,
  numeric_max = excluded.numeric_max,
  passing_numeric = excluded.passing_numeric,
  source_id = excluded.source_id,
  verification_status = excluded.verification_status,
  last_verified_at = excluded.last_verified_at;

insert into public.qualification_grade_bands (
  grading_scale_id, code, label, sort_rank, is_passing
)
select scale.id, fixture.code, fixture.label, fixture.sort_rank, fixture.is_passing
from public.qualification_grading_scales as scale
join (
  values
    ('CAMBRIDGE_A_LEVEL', 'A*', 'A*', 1::smallint, true),
    ('CAMBRIDGE_A_LEVEL', 'A', 'A', 2::smallint, true),
    ('CAMBRIDGE_A_LEVEL', 'B', 'B', 3::smallint, true),
    ('CAMBRIDGE_A_LEVEL', 'C', 'C', 4::smallint, true),
    ('CAMBRIDGE_A_LEVEL', 'D', 'D', 5::smallint, true),
    ('CAMBRIDGE_A_LEVEL', 'E', 'E', 6::smallint, true),
    ('CAMBRIDGE_A_LEVEL', 'U', 'Ungraded', 7::smallint, false),
    ('WASSCE_GRADE', 'A1', 'Excellent', 1::smallint, null),
    ('WASSCE_GRADE', 'B2', 'Very Good', 2::smallint, null),
    ('WASSCE_GRADE', 'B3', 'Good', 3::smallint, null),
    ('WASSCE_GRADE', 'C4', 'Credit', 4::smallint, null),
    ('WASSCE_GRADE', 'C5', 'Credit', 5::smallint, null),
    ('WASSCE_GRADE', 'C6', 'Credit', 6::smallint, null),
    ('WASSCE_GRADE', 'D7', 'Pass', 7::smallint, null),
    ('WASSCE_GRADE', 'E8', 'Pass', 8::smallint, null),
    ('WASSCE_GRADE', 'F9', 'Fail', 9::smallint, null)
) as fixture(scale_code, code, label, sort_rank, is_passing)
  on fixture.scale_code = scale.code
on conflict (grading_scale_id, code) do update
set
  label = excluded.label,
  sort_rank = excluded.sort_rank,
  is_passing = excluded.is_passing;

insert into public.qualification_system_countries (
  qualification_system_id, country_code, relationship
)
select qualification_systems.id, fixture.country_code, fixture.relationship
from (
  values
    ('DE_ABITUR', 'DE', 'national'),
    ('FR_BACCALAUREAT', 'FR', 'national'),
    ('QA_SECONDARY', 'QA', 'national'),
    ('GH_WASSCE', 'GH', 'national'),
    ('BT_CLASS_XII', 'BT', 'national')
) as fixture(code, country_code, relationship)
join public.qualification_systems
  on qualification_systems.code = fixture.code
on conflict (qualification_system_id, country_code) do update
set relationship = excluded.relationship;

insert into public.qualification_aliases (
  qualification_system_id, alias, diploma_country_code,
  language_tag, is_official, source_id
)
select
  qualification_systems.id,
  fixture.alias,
  fixture.country_code,
  fixture.language_tag,
  true,
  qualification_systems.primary_source_id
from (
  values
    ('IB_DIPLOMA', 'IB Diploma Programme', null::text, 'en'),
    ('IB_DIPLOMA', 'International Baccalaureate Diploma', null::text, 'en'),
    ('GB_A_LEVELS', 'Cambridge International A Levels', null::text, 'en'),
    ('GB_A_LEVELS', 'Cambridge International Advanced Level', null::text, 'en'),
    ('DE_ABITUR', 'Allgemeine Hochschulreife', 'DE', 'de'),
    ('DE_ABITUR', 'Abitur', 'DE', 'de'),
    ('FR_BACCALAUREAT', 'Baccalauréat général', 'FR', 'fr'),
    ('QA_SECONDARY', 'Qatari Secondary School Certificate', 'QA', 'en'),
    ('GH_WASSCE', 'West African Senior School Certificate Examination', 'GH', 'en'),
    ('GH_WASSCE', 'WASSCE', 'GH', 'en'),
    ('BT_CLASS_XII', 'Bhutan Class XII Certificate', 'BT', 'en')
) as fixture(code, alias, country_code, language_tag)
join public.qualification_systems
  on qualification_systems.code = fixture.code
on conflict (
  qualification_system_id,
  normalized_alias,
  diploma_country_code
) do update
set
  language_tag = excluded.language_tag,
  is_official = excluded.is_official,
  source_id = excluded.source_id;

insert into public.secondary_subjects (code, canonical_name)
values
  ('MATHEMATICS', 'Mathematics'),
  ('FURTHER_MATHEMATICS', 'Further Mathematics'),
  ('PHYSICS', 'Physics'),
  ('CHEMISTRY', 'Chemistry'),
  ('BIOLOGY', 'Biology'),
  ('COMPUTER_SCIENCE', 'Computer Science'),
  ('ENGLISH_LANGUAGE', 'English Language'),
  ('LITERATURE', 'Literature'),
  ('HISTORY', 'History'),
  ('ECONOMICS', 'Economics'),
  ('GEOGRAPHY', 'Geography'),
  ('BUSINESS', 'Business')
on conflict (code) do update
set canonical_name = excluded.canonical_name, is_active = true;

insert into public.secondary_subject_aliases (
  secondary_subject_id, alias, language_tag
)
select secondary_subjects.id, fixture.alias, 'en'
from (
  values
    ('MATHEMATICS', 'Maths'),
    ('MATHEMATICS', 'Math'),
    ('FURTHER_MATHEMATICS', 'Further Maths'),
    ('ENGLISH_LANGUAGE', 'English'),
    ('COMPUTER_SCIENCE', 'Computing')
) as fixture(code, alias)
join public.secondary_subjects on secondary_subjects.code = fixture.code
on conflict (secondary_subject_id, normalized_alias) do update
set language_tag = excluded.language_tag;

insert into public.qualification_subject_levels (
  qualification_system_id, code, name, sort_rank
)
select qualification_systems.id, fixture.level_code, fixture.name, fixture.rank
from (
  values
    ('IB_DIPLOMA', 'HL', 'Higher Level', 1::smallint),
    ('IB_DIPLOMA', 'SL', 'Standard Level', 2::smallint),
    ('GB_A_LEVELS', 'A_LEVEL', 'A Level', 1::smallint),
    ('GB_A_LEVELS', 'AS_LEVEL', 'AS Level', 2::smallint)
) as fixture(system_code, level_code, name, rank)
join public.qualification_systems
  on qualification_systems.code = fixture.system_code
on conflict (qualification_system_id, code) do update
set name = excluded.name, sort_rank = excluded.sort_rank;

insert into public.assessment_definitions (
  code, canonical_name, category, language_tag, awarding_body_name,
  validity_months, source_id, verification_status, last_verified_at
)
values
  ('IELTS_ACADEMIC', 'IELTS Academic', 'language', 'en', 'IELTS', 24, (select id from public.qualification_sources where publisher = 'IELTS'), 'verified', '2026-07-25T00:00:00Z'),
  ('TOEFL_IBT', 'TOEFL iBT', 'language', 'en', 'Educational Testing Service', 24, (select id from public.qualification_sources where publisher = 'Educational Testing Service'), 'verified', '2026-07-25T00:00:00Z'),
  ('SAT', 'SAT', 'standardized', null, 'College Board', null, (select id from public.qualification_sources where publisher = 'College Board'), 'verified', '2026-07-25T00:00:00Z'),
  ('ACT', 'ACT', 'standardized', null, 'ACT', null, (select id from public.qualification_sources where publisher = 'ACT'), 'verified', '2026-07-25T00:00:00Z')
on conflict (code) do update
set
  canonical_name = excluded.canonical_name,
  category = excluded.category,
  language_tag = excluded.language_tag,
  awarding_body_name = excluded.awarding_body_name,
  validity_months = excluded.validity_months,
  source_id = excluded.source_id,
  verification_status = excluded.verification_status,
  last_verified_at = excluded.last_verified_at;

insert into public.assessment_scales (
  assessment_definition_id, code, name, numeric_min, numeric_max, increment
)
select assessment_definitions.id, fixture.scale_code, fixture.name,
  fixture.minimum, fixture.maximum, fixture.increment
from (
  values
    ('IELTS_ACADEMIC', 'IELTS_BAND', 'IELTS band score', 0::numeric, 9::numeric, 0.5::numeric),
    ('TOEFL_IBT', 'TOEFL_TOTAL', 'TOEFL iBT total', 0::numeric, 120::numeric, 1::numeric),
    ('TOEFL_IBT', 'TOEFL_COMPONENT', 'TOEFL iBT section', 0::numeric, 30::numeric, 1::numeric),
    ('SAT', 'SAT_TOTAL', 'SAT total', 400::numeric, 1600::numeric, 10::numeric),
    ('SAT', 'SAT_SECTION', 'SAT section', 200::numeric, 800::numeric, 10::numeric),
    ('ACT', 'ACT_COMPOSITE', 'ACT composite', 1::numeric, 36::numeric, 1::numeric),
    ('ACT', 'ACT_SECTION', 'ACT section', 1::numeric, 36::numeric, 1::numeric)
) as fixture(test_code, scale_code, name, minimum, maximum, increment)
join public.assessment_definitions
  on assessment_definitions.code = fixture.test_code
on conflict (assessment_definition_id, code) do update
set
  name = excluded.name,
  numeric_min = excluded.numeric_min,
  numeric_max = excluded.numeric_max,
  increment = excluded.increment;

insert into public.assessment_components (
  assessment_definition_id, code, name, grading_scale_id
)
select definition.id, fixture.component_code, fixture.name, scale.id
from (
  values
    ('IELTS_ACADEMIC', 'LISTENING', 'Listening', 'IELTS_BAND'),
    ('IELTS_ACADEMIC', 'READING', 'Reading', 'IELTS_BAND'),
    ('IELTS_ACADEMIC', 'WRITING', 'Writing', 'IELTS_BAND'),
    ('IELTS_ACADEMIC', 'SPEAKING', 'Speaking', 'IELTS_BAND'),
    ('TOEFL_IBT', 'READING', 'Reading', 'TOEFL_COMPONENT'),
    ('TOEFL_IBT', 'LISTENING', 'Listening', 'TOEFL_COMPONENT'),
    ('TOEFL_IBT', 'SPEAKING', 'Speaking', 'TOEFL_COMPONENT'),
    ('TOEFL_IBT', 'WRITING', 'Writing', 'TOEFL_COMPONENT'),
    ('SAT', 'READING_WRITING', 'Reading and Writing', 'SAT_SECTION'),
    ('SAT', 'MATH', 'Math', 'SAT_SECTION'),
    ('ACT', 'ENGLISH', 'English', 'ACT_SECTION'),
    ('ACT', 'MATH', 'Mathematics', 'ACT_SECTION'),
    ('ACT', 'READING', 'Reading', 'ACT_SECTION'),
    ('ACT', 'SCIENCE', 'Science', 'ACT_SECTION')
) as fixture(test_code, component_code, name, scale_code)
join public.assessment_definitions as definition
  on definition.code = fixture.test_code
join public.assessment_scales as scale
  on scale.assessment_definition_id = definition.id
  and scale.code = fixture.scale_code
on conflict (assessment_definition_id, code) do update
set name = excluded.name, grading_scale_id = excluded.grading_scale_id;

update public.qualification_systems
set is_active = true, verification_status = 'verified'
where code in (
  'IB_DIPLOMA',
  'GB_A_LEVELS',
  'DE_ABITUR',
  'FR_BACCALAUREAT',
  'QA_SECONDARY',
  'GH_WASSCE',
  'BT_CLASS_XII'
);

-- ---------------------------------------------------------------------------
-- Indexes, RLS policies, and explicit Data API grants
-- ---------------------------------------------------------------------------

create index qualification_sources_country_idx
  on public.qualification_sources (jurisdiction_country_code)
  where jurisdiction_country_code is not null;
create index awarding_bodies_country_idx
  on public.awarding_bodies (country_code)
  where country_code is not null;
create index awarding_bodies_source_idx
  on public.awarding_bodies (source_id);
create index qualification_systems_awarding_body_idx
  on public.qualification_systems (awarding_body_id);
create index qualification_systems_source_idx
  on public.qualification_systems (primary_source_id);
create index qualification_systems_diploma_country_idx
  on public.qualification_systems (diploma_country_code)
  where diploma_country_code is not null;
create index qualification_system_countries_country_idx
  on public.qualification_system_countries (country_code);
create index qualification_aliases_system_idx
  on public.qualification_aliases (qualification_system_id);
create index qualification_aliases_normalized_idx
  on public.qualification_aliases (normalized_alias);
create index qualification_aliases_source_idx
  on public.qualification_aliases (source_id);
create index qualification_aliases_country_idx
  on public.qualification_aliases (diploma_country_code)
  where diploma_country_code is not null;
create index qualification_grading_scales_system_idx
  on public.qualification_grading_scales (qualification_system_id);
create index qualification_grading_scales_source_idx
  on public.qualification_grading_scales (source_id);
create index qualification_grade_bands_scale_idx
  on public.qualification_grade_bands (grading_scale_id);
create index secondary_subject_aliases_subject_idx
  on public.secondary_subject_aliases (secondary_subject_id);
create index secondary_subject_aliases_normalized_idx
  on public.secondary_subject_aliases (normalized_alias);
create index qualification_subject_levels_system_idx
  on public.qualification_subject_levels (qualification_system_id);
create index assessment_definitions_source_idx
  on public.assessment_definitions (source_id);
create index assessment_scales_definition_idx
  on public.assessment_scales (assessment_definition_id);
create index assessment_components_definition_idx
  on public.assessment_components (assessment_definition_id);
create index assessment_components_scale_idx
  on public.assessment_components (grading_scale_id);
create index qualification_equivalencies_source_system_idx
  on public.qualification_equivalencies (source_qualification_system_id);
create index qualification_equivalencies_reference_system_idx
  on public.qualification_equivalencies (reference_qualification_system_id)
  where reference_qualification_system_id is not null;
create index qualification_equivalencies_jurisdiction_idx
  on public.qualification_equivalencies (jurisdiction_country_code);
create index qualification_equivalencies_source_idx
  on public.qualification_equivalencies (source_id);
create index applicant_credentials_user_idx
  on public.applicant_secondary_credentials (user_id);
create index applicant_credentials_country_idx
  on public.applicant_secondary_credentials (diploma_country_code);
create index applicant_credentials_claimed_system_idx
  on public.applicant_secondary_credentials (claimed_qualification_system_id)
  where claimed_qualification_system_id is not null;
create index applicant_credentials_awarding_body_idx
  on public.applicant_secondary_credentials (awarding_body_id)
  where awarding_body_id is not null;
create index applicant_credentials_scale_idx
  on public.applicant_secondary_credentials (overall_grading_scale_id)
  where overall_grading_scale_id is not null;
create index applicant_credentials_grade_band_idx
  on public.applicant_secondary_credentials (overall_grade_band_id)
  where overall_grade_band_id is not null;
create index applicant_credentials_school_country_idx
  on public.applicant_secondary_credentials (school_country_code)
  where school_country_code is not null;
create index applicant_credential_subjects_owner_idx
  on public.applicant_credential_subjects (credential_id, user_id);
create index applicant_credential_subjects_subject_idx
  on public.applicant_credential_subjects (secondary_subject_id)
  where secondary_subject_id is not null;
create index applicant_credential_subjects_level_idx
  on public.applicant_credential_subjects (subject_level_id)
  where subject_level_id is not null;
create index applicant_credential_subjects_scale_idx
  on public.applicant_credential_subjects (grading_scale_id)
  where grading_scale_id is not null;
create index applicant_credential_subjects_band_idx
  on public.applicant_credential_subjects (grade_band_id)
  where grade_band_id is not null;
create index applicant_credential_mappings_user_idx
  on public.applicant_credential_mappings (user_id);
create index applicant_credential_mappings_system_idx
  on public.applicant_credential_mappings (qualification_system_id)
  where qualification_system_id is not null;
create index applicant_credential_mappings_alias_idx
  on public.applicant_credential_mappings (source_alias_id)
  where source_alias_id is not null;
create index applicant_assessment_attempts_user_idx
  on public.applicant_assessment_attempts (user_id);
create index applicant_assessment_attempts_definition_idx
  on public.applicant_assessment_attempts (assessment_definition_id)
  where assessment_definition_id is not null;
create index applicant_assessment_attempts_scale_idx
  on public.applicant_assessment_attempts (grading_scale_id)
  where grading_scale_id is not null;
create index applicant_assessment_scores_owner_idx
  on public.applicant_assessment_scores (attempt_id, user_id);
create index applicant_assessment_scores_component_idx
  on public.applicant_assessment_scores (assessment_component_id);
create index applicant_assessment_scores_scale_idx
  on public.applicant_assessment_scores (grading_scale_id);
create index program_academic_requirements_set_idx
  on public.program_academic_requirements (requirement_set_id);
create index program_academic_requirements_scale_idx
  on public.program_academic_requirements (grading_scale_id)
  where grading_scale_id is not null;
create index program_academic_requirements_band_idx
  on public.program_academic_requirements (threshold_grade_band_id)
  where threshold_grade_band_id is not null;
create index program_grade_profile_requirements_parent_idx
  on public.program_grade_profile_requirements (academic_requirement_id);
create index program_grade_profile_requirements_band_idx
  on public.program_grade_profile_requirements (minimum_grade_band_id);
create index program_subject_requirement_groups_set_idx
  on public.program_subject_requirement_groups (requirement_set_id);
create index program_subject_requirements_group_idx
  on public.program_subject_requirements (group_id);
create index program_subject_requirements_subject_idx
  on public.program_subject_requirements (secondary_subject_id);
create index program_subject_requirements_level_idx
  on public.program_subject_requirements (subject_level_id)
  where subject_level_id is not null;
create index program_subject_requirements_scale_idx
  on public.program_subject_requirements (grading_scale_id);
create index program_subject_requirements_band_idx
  on public.program_subject_requirements (threshold_grade_band_id)
  where threshold_grade_band_id is not null;
create index program_assessment_requirement_groups_set_idx
  on public.program_assessment_requirement_groups (requirement_set_id);
create index program_assessment_requirements_group_idx
  on public.program_assessment_requirements (group_id);
create index program_assessment_requirements_definition_idx
  on public.program_assessment_requirements (assessment_definition_id);
create index program_assessment_requirements_scale_idx
  on public.program_assessment_requirements (grading_scale_id);
create index program_assessment_component_requirements_parent_idx
  on public.program_assessment_component_requirements (
    assessment_requirement_id
  );
create index program_assessment_component_requirements_component_idx
  on public.program_assessment_component_requirements (
    assessment_component_id
  );
create index program_assessment_component_requirements_scale_idx
  on public.program_assessment_component_requirements (grading_scale_id);

alter table public.qualification_sources enable row level security;
alter table public.awarding_bodies enable row level security;
alter table public.qualification_system_countries enable row level security;
alter table public.qualification_aliases enable row level security;
alter table public.qualification_grading_scales enable row level security;
alter table public.qualification_grade_bands enable row level security;
alter table public.secondary_subjects enable row level security;
alter table public.secondary_subject_aliases enable row level security;
alter table public.qualification_subject_levels enable row level security;
alter table public.assessment_definitions enable row level security;
alter table public.assessment_scales enable row level security;
alter table public.assessment_components enable row level security;
alter table public.qualification_equivalencies enable row level security;
alter table public.applicant_secondary_credentials enable row level security;
alter table public.applicant_credential_subjects enable row level security;
alter table public.applicant_credential_mappings enable row level security;
alter table public.applicant_assessment_attempts enable row level security;
alter table public.applicant_assessment_scores enable row level security;
alter table public.program_academic_requirements enable row level security;
alter table public.program_grade_profile_requirements enable row level security;
alter table public.program_subject_requirement_groups enable row level security;
alter table public.program_subject_requirements enable row level security;
alter table public.program_assessment_requirement_groups enable row level security;
alter table public.program_assessment_requirements enable row level security;
alter table public.program_assessment_component_requirements
  enable row level security;

-- Replace Stage 3's broad active-system policy with verified registry access.
drop policy if exists qualification_systems_read
  on public.qualification_systems;
create policy qualification_systems_read
on public.qualification_systems for select
to anon, authenticated
using (
  is_active
  and verification_status = 'verified'
  and exists (
    select 1
    from public.qualification_sources
    where qualification_sources.id =
      qualification_systems.primary_source_id
      and qualification_sources.is_official
      and qualification_sources.verification_status = 'verified'
  )
  and exists (
    select 1
    from public.awarding_bodies
    where awarding_bodies.id = qualification_systems.awarding_body_id
      and awarding_bodies.verification_status = 'verified'
  )
);

create policy qualification_sources_read
on public.qualification_sources for select
to anon, authenticated
using (is_official and verification_status = 'verified');

create policy awarding_bodies_read
on public.awarding_bodies for select
to anon, authenticated
using (
  verification_status = 'verified'
  and exists (
    select 1
    from public.qualification_sources
    where qualification_sources.id = awarding_bodies.source_id
      and qualification_sources.is_official
      and qualification_sources.verification_status = 'verified'
  )
);

create policy qualification_system_countries_read
on public.qualification_system_countries for select
to anon, authenticated
using (
  exists (
    select 1 from public.qualification_systems
    where qualification_systems.id = qualification_system_id
      and qualification_systems.is_active
      and qualification_systems.verification_status = 'verified'
  )
);

create policy qualification_aliases_read
on public.qualification_aliases for select
to anon, authenticated
using (
  is_official
  and exists (
    select 1 from public.qualification_systems
    where qualification_systems.id = qualification_system_id
      and qualification_systems.is_active
      and qualification_systems.verification_status = 'verified'
  )
  and exists (
    select 1
    from public.qualification_sources
    where qualification_sources.id = qualification_aliases.source_id
      and qualification_sources.is_official
      and qualification_sources.verification_status = 'verified'
  )
);

create policy qualification_grading_scales_read
on public.qualification_grading_scales for select
to anon, authenticated
using (
  verification_status = 'verified'
  and exists (
    select 1 from public.qualification_systems
    where qualification_systems.id = qualification_system_id
      and qualification_systems.is_active
      and qualification_systems.verification_status = 'verified'
  )
  and exists (
    select 1
    from public.qualification_sources
    where qualification_sources.id = qualification_grading_scales.source_id
      and qualification_sources.is_official
      and qualification_sources.verification_status = 'verified'
  )
);

create policy qualification_grade_bands_read
on public.qualification_grade_bands for select
to anon, authenticated
using (
  exists (
    select 1 from public.qualification_grading_scales
    where qualification_grading_scales.id = grading_scale_id
      and qualification_grading_scales.verification_status = 'verified'
  )
);

create policy secondary_subjects_read
on public.secondary_subjects for select
to anon, authenticated
using (is_active);

create policy secondary_subject_aliases_read
on public.secondary_subject_aliases for select
to anon, authenticated
using (
  exists (
    select 1 from public.secondary_subjects
    where secondary_subjects.id = secondary_subject_id
      and secondary_subjects.is_active
  )
);

create policy qualification_subject_levels_read
on public.qualification_subject_levels for select
to anon, authenticated
using (
  exists (
    select 1 from public.qualification_systems
    where qualification_systems.id = qualification_system_id
      and qualification_systems.is_active
      and qualification_systems.verification_status = 'verified'
  )
);

create policy assessment_definitions_read
on public.assessment_definitions for select
to anon, authenticated
using (
  verification_status = 'verified'
  and exists (
    select 1
    from public.qualification_sources
    where qualification_sources.id = assessment_definitions.source_id
      and qualification_sources.is_official
      and qualification_sources.verification_status = 'verified'
  )
);
create policy assessment_scales_read
on public.assessment_scales for select
to anon, authenticated
using (
  exists (
    select 1 from public.assessment_definitions
    where assessment_definitions.id = assessment_definition_id
      and assessment_definitions.verification_status = 'verified'
  )
);
create policy assessment_components_read
on public.assessment_components for select
to anon, authenticated
using (
  exists (
    select 1 from public.assessment_definitions
    where assessment_definitions.id = assessment_definition_id
      and assessment_definitions.verification_status = 'verified'
  )
);
create policy qualification_equivalencies_read
on public.qualification_equivalencies for select
to anon, authenticated
using (
  review_status = 'verified'
  and confidence = 'high'
  and exists (
    select 1
    from public.qualification_sources
    where qualification_sources.id = qualification_equivalencies.source_id
      and qualification_sources.is_official
      and qualification_sources.verification_status = 'verified'
  )
);

create policy applicant_credentials_select_own
on public.applicant_secondary_credentials for select
to authenticated
using (user_id = (select auth.jwt()->>'sub'));
create policy applicant_credentials_insert_own
on public.applicant_secondary_credentials for insert
to authenticated
with check (user_id = (select auth.jwt()->>'sub'));
create policy applicant_credentials_update_own
on public.applicant_secondary_credentials for update
to authenticated
using (user_id = (select auth.jwt()->>'sub'))
with check (user_id = (select auth.jwt()->>'sub'));
create policy applicant_credentials_delete_own
on public.applicant_secondary_credentials for delete
to authenticated
using (user_id = (select auth.jwt()->>'sub'));

create policy applicant_credential_subjects_select_own
on public.applicant_credential_subjects for select
to authenticated
using (user_id = (select auth.jwt()->>'sub'));
create policy applicant_credential_subjects_insert_own
on public.applicant_credential_subjects for insert
to authenticated
with check (user_id = (select auth.jwt()->>'sub'));
create policy applicant_credential_subjects_update_own
on public.applicant_credential_subjects for update
to authenticated
using (user_id = (select auth.jwt()->>'sub'))
with check (user_id = (select auth.jwt()->>'sub'));
create policy applicant_credential_subjects_delete_own
on public.applicant_credential_subjects for delete
to authenticated
using (user_id = (select auth.jwt()->>'sub'));

create policy applicant_credential_mappings_select_own
on public.applicant_credential_mappings for select
to authenticated
using (user_id = (select auth.jwt()->>'sub'));

create policy applicant_assessment_attempts_select_own
on public.applicant_assessment_attempts for select
to authenticated
using (user_id = (select auth.jwt()->>'sub'));
create policy applicant_assessment_attempts_insert_own
on public.applicant_assessment_attempts for insert
to authenticated
with check (user_id = (select auth.jwt()->>'sub'));
create policy applicant_assessment_attempts_update_own
on public.applicant_assessment_attempts for update
to authenticated
using (user_id = (select auth.jwt()->>'sub'))
with check (user_id = (select auth.jwt()->>'sub'));
create policy applicant_assessment_attempts_delete_own
on public.applicant_assessment_attempts for delete
to authenticated
using (user_id = (select auth.jwt()->>'sub'));

create policy applicant_assessment_scores_select_own
on public.applicant_assessment_scores for select
to authenticated
using (user_id = (select auth.jwt()->>'sub'));
create policy applicant_assessment_scores_insert_own
on public.applicant_assessment_scores for insert
to authenticated
with check (user_id = (select auth.jwt()->>'sub'));
create policy applicant_assessment_scores_update_own
on public.applicant_assessment_scores for update
to authenticated
using (user_id = (select auth.jwt()->>'sub'))
with check (user_id = (select auth.jwt()->>'sub'));
create policy applicant_assessment_scores_delete_own
on public.applicant_assessment_scores for delete
to authenticated
using (user_id = (select auth.jwt()->>'sub'));

-- Program requirement children inherit the Stage 3 public-program boundary.
create policy program_academic_requirements_read
on public.program_academic_requirements for select
to anon, authenticated
using (
  exists (
    select 1 from public.program_requirement_sets
    where program_requirement_sets.id = requirement_set_id
      and private.is_public_bachelor_program(
        program_requirement_sets.program_id
      )
  )
);
create policy program_grade_profile_requirements_read
on public.program_grade_profile_requirements for select
to anon, authenticated
using (
  exists (
    select 1
    from public.program_academic_requirements
    join public.program_requirement_sets
      on program_requirement_sets.id =
        program_academic_requirements.requirement_set_id
    where program_academic_requirements.id = academic_requirement_id
      and private.is_public_bachelor_program(
        program_requirement_sets.program_id
      )
  )
);
create policy program_subject_requirement_groups_read
on public.program_subject_requirement_groups for select
to anon, authenticated
using (
  exists (
    select 1 from public.program_requirement_sets
    where program_requirement_sets.id = requirement_set_id
      and private.is_public_bachelor_program(
        program_requirement_sets.program_id
      )
  )
);
create policy program_subject_requirements_read
on public.program_subject_requirements for select
to anon, authenticated
using (
  exists (
    select 1
    from public.program_subject_requirement_groups
    join public.program_requirement_sets
      on program_requirement_sets.id =
        program_subject_requirement_groups.requirement_set_id
    where program_subject_requirement_groups.id = group_id
      and private.is_public_bachelor_program(
        program_requirement_sets.program_id
      )
  )
);
create policy program_assessment_requirement_groups_read
on public.program_assessment_requirement_groups for select
to anon, authenticated
using (
  exists (
    select 1 from public.program_requirement_sets
    where program_requirement_sets.id = requirement_set_id
      and private.is_public_bachelor_program(
        program_requirement_sets.program_id
      )
  )
);
create policy program_assessment_requirements_read
on public.program_assessment_requirements for select
to anon, authenticated
using (
  exists (
    select 1
    from public.program_assessment_requirement_groups
    join public.program_requirement_sets
      on program_requirement_sets.id =
        program_assessment_requirement_groups.requirement_set_id
    where program_assessment_requirement_groups.id = group_id
      and private.is_public_bachelor_program(
        program_requirement_sets.program_id
      )
  )
);
create policy program_assessment_component_requirements_read
on public.program_assessment_component_requirements for select
to anon, authenticated
using (
  exists (
    select 1
    from public.program_assessment_requirements
    join public.program_assessment_requirement_groups
      on program_assessment_requirement_groups.id =
        program_assessment_requirements.group_id
    join public.program_requirement_sets
      on program_requirement_sets.id =
        program_assessment_requirement_groups.requirement_set_id
    where program_assessment_requirements.id = assessment_requirement_id
      and private.is_public_bachelor_program(
        program_requirement_sets.program_id
      )
  )
);

revoke all on table
  public.qualification_sources,
  public.awarding_bodies,
  public.qualification_system_countries,
  public.qualification_aliases,
  public.qualification_grading_scales,
  public.qualification_grade_bands,
  public.secondary_subjects,
  public.secondary_subject_aliases,
  public.qualification_subject_levels,
  public.assessment_definitions,
  public.assessment_scales,
  public.assessment_components,
  public.qualification_equivalencies,
  public.applicant_secondary_credentials,
  public.applicant_credential_subjects,
  public.applicant_credential_mappings,
  public.applicant_assessment_attempts,
  public.applicant_assessment_scores,
  public.program_academic_requirements,
  public.program_grade_profile_requirements,
  public.program_subject_requirement_groups,
  public.program_subject_requirements,
  public.program_assessment_requirement_groups,
  public.program_assessment_requirements,
  public.program_assessment_component_requirements
from public, anon, authenticated, service_role;

grant select on table
  public.qualification_sources,
  public.awarding_bodies,
  public.qualification_system_countries,
  public.qualification_aliases,
  public.qualification_grading_scales,
  public.qualification_grade_bands,
  public.secondary_subjects,
  public.secondary_subject_aliases,
  public.qualification_subject_levels,
  public.assessment_definitions,
  public.assessment_scales,
  public.assessment_components,
  public.qualification_equivalencies,
  public.program_academic_requirements,
  public.program_grade_profile_requirements,
  public.program_subject_requirement_groups,
  public.program_subject_requirements,
  public.program_assessment_requirement_groups,
  public.program_assessment_requirements,
  public.program_assessment_component_requirements
to anon, authenticated;

grant select, insert, update, delete on table
  public.applicant_secondary_credentials,
  public.applicant_credential_subjects,
  public.applicant_assessment_attempts,
  public.applicant_assessment_scores
to authenticated;
grant select on table public.applicant_credential_mappings
to authenticated;

grant select, insert, update, delete on table
  public.qualification_sources,
  public.awarding_bodies,
  public.qualification_system_countries,
  public.qualification_aliases,
  public.qualification_grading_scales,
  public.qualification_grade_bands,
  public.secondary_subjects,
  public.secondary_subject_aliases,
  public.qualification_subject_levels,
  public.assessment_definitions,
  public.assessment_scales,
  public.assessment_components,
  public.qualification_equivalencies,
  public.applicant_secondary_credentials,
  public.applicant_credential_subjects,
  public.applicant_credential_mappings,
  public.applicant_assessment_attempts,
  public.applicant_assessment_scores,
  public.program_academic_requirements,
  public.program_grade_profile_requirements,
  public.program_subject_requirement_groups,
  public.program_subject_requirements,
  public.program_assessment_requirement_groups,
  public.program_assessment_requirements,
  public.program_assessment_component_requirements
to service_role;

revoke all on function private.validate_native_grade_reference()
  from public, anon, authenticated, service_role;
revoke all on function private.validate_stage4_registry_lineage()
  from public, anon, authenticated, service_role;
revoke all on function private.protect_ai_credential_mapping()
  from public, anon, authenticated, service_role;
revoke all on function private.assert_qualification_publishable(uuid)
  from public, anon, authenticated, service_role;
revoke all on function private.validate_qualification_promotion()
  from public, anon, authenticated, service_role;
revoke all on function private.assert_program_publishable(uuid, text)
  from public, anon, authenticated, service_role;
revoke all on function private.recheck_stage4_requirement_dependency()
  from public, anon, authenticated, service_role;

comment on table public.qualification_equivalencies is
  'Recognition evidence only. This table intentionally contains no grade-conversion fields.';
comment on table public.applicant_credential_mappings is
  'Trusted mapping decisions. Applicants have read-only access to their own row.';
comment on table public.program_academic_requirements is
  'Qualification-native requirements. Never compare values across grading scales.';
