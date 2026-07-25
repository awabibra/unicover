begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
set constraints all immediate;

select plan(37);

select is(
  (
    select count(*)
    from pg_class
    join pg_namespace on pg_namespace.oid = pg_class.relnamespace
    where pg_namespace.nspname = 'public'
      and pg_class.relkind = 'r'
      and pg_class.relname = any (
        array[
          'qualification_sources',
          'awarding_bodies',
          'qualification_system_countries',
          'qualification_aliases',
          'qualification_grading_scales',
          'qualification_grade_bands',
          'secondary_subjects',
          'secondary_subject_aliases',
          'qualification_subject_levels',
          'assessment_definitions',
          'assessment_scales',
          'assessment_components',
          'qualification_equivalencies',
          'applicant_secondary_credentials',
          'applicant_credential_subjects',
          'applicant_credential_mappings',
          'applicant_assessment_attempts',
          'applicant_assessment_scores',
          'program_academic_requirements',
          'program_grade_profile_requirements',
          'program_subject_requirement_groups',
          'program_subject_requirements',
          'program_assessment_requirement_groups',
          'program_assessment_requirements',
          'program_assessment_component_requirements'
        ]
      )
  ),
  25::bigint,
  'all Stage 4 public tables exist'
);

select ok(
  (
    select bool_and(relrowsecurity)
    from pg_class
    join pg_namespace on pg_namespace.oid = pg_class.relnamespace
    where pg_namespace.nspname = 'public'
      and pg_class.relname = any (
        array[
          'qualification_sources',
          'awarding_bodies',
          'qualification_system_countries',
          'qualification_aliases',
          'qualification_grading_scales',
          'qualification_grade_bands',
          'secondary_subjects',
          'secondary_subject_aliases',
          'qualification_subject_levels',
          'assessment_definitions',
          'assessment_scales',
          'assessment_components',
          'qualification_equivalencies',
          'applicant_secondary_credentials',
          'applicant_credential_subjects',
          'applicant_credential_mappings',
          'applicant_assessment_attempts',
          'applicant_assessment_scores',
          'program_academic_requirements',
          'program_grade_profile_requirements',
          'program_subject_requirement_groups',
          'program_subject_requirements',
          'program_assessment_requirement_groups',
          'program_assessment_requirements',
          'program_assessment_component_requirements'
        ]
      )
  ),
  'RLS is enabled on every Stage 4 public table'
);

select is(
  (
    select count(*)
    from pg_class
    join pg_namespace on pg_namespace.oid = pg_class.relnamespace
    where pg_namespace.nspname = 'private'
      and pg_class.relname = any (
        array[
          'legacy_stage3_program_academic_requirements',
          'legacy_stage3_program_subject_requirements',
          'legacy_stage3_program_language_requirements',
          'legacy_stage3_program_test_requirements'
        ]
      )
  ),
  4::bigint,
  'every Stage 3 requirement leaf is preserved in the private archive'
);

select ok(
  to_regclass('public.program_language_requirements') is null
  and to_regclass('public.program_test_requirements') is null,
  'legacy described-only requirement leaves are not exposed'
);

select is(
  (
    select count(*)
    from public.qualification_systems
    where is_active and verification_status = 'verified'
  ),
  7::bigint,
  'seven sourced qualification fixtures are active'
);

select is(
  (
    select count(*)
    from public.qualification_systems
    where code in ('US_HIGH_SCHOOL', 'NATIONAL_OTHER')
      and not is_active
      and verification_status = 'archived'
  ),
  2::bigint,
  'misleading generic qualification placeholders are archived'
);

select ok(
  not exists (
    select 1
    from public.qualification_systems
    left join public.qualification_sources
      on qualification_sources.id =
        qualification_systems.primary_source_id
    where qualification_systems.is_active
      and qualification_systems.verification_status = 'verified'
      and (
        qualification_sources.id is null
        or not qualification_sources.is_official
        or qualification_sources.verification_status <> 'verified'
      )
  ),
  'every active qualification has verified official identity evidence'
);

select ok(
  exists (
    select 1
    from public.qualification_grading_scales
    where code = 'ABITUR_OVERALL'
      and direction = 'lower_is_better'
  )
  and exists (
    select 1
    from public.qualification_grading_scales
    where code = 'CAMBRIDGE_A_LEVEL'
      and direction = 'ordered_labels'
  ),
  'native lower-is-better and ordinal scales are represented explicitly'
);

select ok(
  not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'qualification_equivalencies'
      and column_name in (
        'conversion_factor',
        'converted_grade',
        'universal_gpa',
        'gpa'
      )
  ),
  'equivalency evidence contains no grade conversion fields'
);

select ok(
  not exists (
    select 1
    from information_schema.role_table_grants
    where table_schema = 'public'
      and table_name = 'applicant_credential_mappings'
      and grantee = 'authenticated'
      and privilege_type <> 'SELECT'
  ),
  'applicants cannot write protected mapping decisions'
);

select is(
  (
    select count(distinct table_name)
    from information_schema.role_table_grants
    where table_schema = 'public'
      and grantee = 'authenticated'
      and privilege_type = 'INSERT'
      and table_name = any (
        array[
          'applicant_secondary_credentials',
          'applicant_credential_subjects',
          'applicant_assessment_attempts',
          'applicant_assessment_scores'
        ]
      )
  ),
  4::bigint,
  'authenticated users can write only their raw applicant evidence'
);

select ok(
  not exists (
    select 1
    from information_schema.role_table_grants
    where table_schema = 'public'
      and grantee = 'anon'
      and table_name like 'applicant_%'
  ),
  'anonymous users have no applicant-data grants'
);

select ok(
  not exists (
    select 1
    from information_schema.role_table_grants
    where table_schema = 'public'
      and grantee = 'anon'
      and privilege_type <> 'SELECT'
  ),
  'anonymous Data API grants remain read-only'
);

select ok(
  exists (
    select 1
    from information_schema.role_table_grants
    where table_schema = 'public'
      and table_name = 'applicant_credential_mappings'
      and grantee = 'authenticated'
      and privilege_type = 'SELECT'
  ),
  'applicants may read their own mapping decision'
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
          'public.qualification_sources'::regclass,
          'public.awarding_bodies'::regclass,
          'public.qualification_system_countries'::regclass,
          'public.qualification_aliases'::regclass,
          'public.qualification_grading_scales'::regclass,
          'public.qualification_grade_bands'::regclass,
          'public.secondary_subject_aliases'::regclass,
          'public.qualification_subject_levels'::regclass,
          'public.assessment_definitions'::regclass,
          'public.assessment_scales'::regclass,
          'public.assessment_components'::regclass,
          'public.qualification_equivalencies'::regclass,
          'public.applicant_secondary_credentials'::regclass,
          'public.applicant_credential_subjects'::regclass,
          'public.applicant_credential_mappings'::regclass,
          'public.applicant_assessment_attempts'::regclass,
          'public.applicant_assessment_scores'::regclass,
          'public.program_academic_requirements'::regclass,
          'public.program_grade_profile_requirements'::regclass,
          'public.program_subject_requirement_groups'::regclass,
          'public.program_subject_requirements'::regclass,
          'public.program_assessment_requirement_groups'::regclass,
          'public.program_assessment_requirements'::regclass,
          'public.program_assessment_component_requirements'::regclass
        ]
      )
      and not exists (
        select 1
        from pg_index
        where pg_index.indrelid = constraint_record.conrelid
          and attribute_record.attnum = any (pg_index.indkey)
      )
  ),
  'every Stage 4 foreign-key column is indexed'
);

select is(
  (
    select count(distinct tablename)
    from pg_policies
    where schemaname = 'public'
      and tablename = any (
        array[
          'applicant_secondary_credentials',
          'applicant_credential_subjects',
          'applicant_assessment_attempts',
          'applicant_assessment_scores'
        ]
      )
      and qual like '%auth.jwt()%sub%'
  ),
  4::bigint,
  'every applicant evidence table has Clerk-sub USING protection'
);

select is(
  (
    select count(distinct tablename)
    from pg_policies
    where schemaname = 'public'
      and tablename = any (
        array[
          'applicant_secondary_credentials',
          'applicant_credential_subjects',
          'applicant_assessment_attempts',
          'applicant_assessment_scores'
        ]
      )
      and with_check like '%auth.jwt()%sub%'
  ),
  4::bigint,
  'every applicant evidence table has Clerk-sub WITH CHECK protection'
);

select ok(
  exists (
    select 1
    from information_schema.role_table_grants
    where table_schema = 'public'
      and table_name = 'applicant_credential_mappings'
      and grantee = 'service_role'
      and privilege_type = 'UPDATE'
  ),
  'trusted server curation can update mapping decisions'
);

select ok(
  not exists (
    select 1
    from pg_proc
    join pg_namespace on pg_namespace.oid = pg_proc.pronamespace
    where pg_namespace.nspname = 'public'
      and pg_proc.prosecdef
  ),
  'no privileged function is exposed in the public schema'
);

select ok(
  exists (
    select 1
    from pg_trigger
    where tgrelid = 'public.applicant_credential_mappings'::regclass
      and tgname = 'protect_ai_credential_mapping'
      and not tgisinternal
  ),
  'mapping review-state protection is enforced by a trigger'
);

select is(
  (
    select count(*)
    from pg_trigger
    where tgname like 'validate_%_lineage'
      and not tgisinternal
  ),
  10::bigint,
  'registry and native-scale lineage checks cover every structured write path'
);

select ok(
  pg_get_functiondef(
    'private.assert_program_publishable(uuid,text)'::regprocedure
  ) like '%complete sourced native-scale qualification route%'
  and pg_get_functiondef(
    'private.assert_program_publishable(uuid,text)'::regprocedure
  ) like '%qualification_grading_scales%',
  'matchable publication requires a sourced native-scale route'
);

select ok(
  (
    select count(*)
    from public.qualification_sources
    where is_official and verification_status = 'verified'
  ) >= 11,
  'qualification and assessment fixtures retain official source evidence'
);

select ok(
  exists (
    select 1
    from public.country_taxonomy
    where iso_alpha2 = 'KI'
  ),
  'uncommon applicant diploma countries remain available globally'
);

insert into public.user_profiles (id, degree_level)
values
  ('clerk_stage4_a', 'Bachelor''s'),
  ('clerk_stage4_b', 'Bachelor''s');

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"clerk_stage4_a","role":"authenticated"}',
  true
);

select lives_ok(
  $$
    insert into public.applicant_secondary_credentials (
      id,
      user_id,
      diploma_country_code,
      exact_credential_name,
      awarding_body_unknown,
      completion_status,
      graduation_year,
      result_kind,
      original_scale_name,
      raw_result
    )
    values (
      '00000000-0000-0000-0000-000000004001',
      'clerk_stage4_a',
      'KI',
      'Island Secondary Completion Award',
      true,
      'in_progress',
      2027,
      'predicted',
      'School-reported descriptors',
      'Predicted strong pass'
    )
  $$,
  'an unknown diploma preserves raw evidence'
);

select is(
  (
    select raw_result
    from public.applicant_secondary_credentials
    where id = '00000000-0000-0000-0000-000000004001'
  ),
  'Predicted strong pass',
  'unknown diploma data is queryable without a registry mapping'
);

select is(
  (select count(*) from public.applicant_secondary_credentials),
  1::bigint,
  'the Clerk subject sees its own credential'
);

reset role;
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"clerk_stage4_b","role":"authenticated"}',
  true
);

select is(
  (select count(*) from public.applicant_secondary_credentials),
  0::bigint,
  'another applicant cannot read the credential'
);

select throws_matching(
  $$
    insert into public.applicant_secondary_credentials (
      user_id,
      diploma_country_code,
      exact_credential_name,
      awarding_body_unknown,
      completion_status,
      graduation_year,
      result_kind,
      original_scale_name,
      raw_result
    )
    values (
      'clerk_stage4_a',
      'US',
      'Private diploma',
      true,
      'completed',
      2026,
      'final',
      'Raw',
      'Pass'
    )
  $$,
  '.+row-level security.+',
  'WITH CHECK prevents writing another applicant credential'
);

select throws_matching(
  $$
    insert into public.applicant_credential_mappings (
      credential_id,
      user_id,
      review_state,
      confidence,
      mapping_method
    )
    values (
      '00000000-0000-0000-0000-000000004001',
      'clerk_stage4_a',
      'needs_review',
      'unknown',
      'unknown'
    )
  $$,
  '.+permission denied.+',
  'applicants cannot create their own mapping decision'
);

reset role;

select lives_ok(
  $$
    insert into public.applicant_credential_mappings (
      credential_id,
      user_id,
      review_state,
      confidence,
      mapping_method,
      notes
    )
    values (
      '00000000-0000-0000-0000-000000004001',
      'clerk_stage4_a',
      'needs_review',
      'unknown',
      'unknown',
      'No unique sourced mapping'
    )
  $$,
  'trusted curation can mark an unknown diploma for review'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"clerk_stage4_a","role":"authenticated"}',
  true
);

select is(
  (
    select review_state
    from public.applicant_credential_mappings
    where credential_id = '00000000-0000-0000-0000-000000004001'
  ),
  'needs_review',
  'the applicant can read but not author the review outcome'
);

select throws_matching(
  $$
    update public.applicant_credential_mappings
    set review_state = 'verified'
    where credential_id = '00000000-0000-0000-0000-000000004001'
  $$,
  '.+permission denied.+',
  'the applicant cannot approve an equivalency'
);

reset role;

select lives_ok(
  $$
    insert into public.applicant_secondary_credentials (
      id,
      user_id,
      claimed_qualification_system_id,
      diploma_country_code,
      exact_credential_name,
      awarding_body_id,
      completion_status,
      graduation_year,
      result_kind,
      overall_grading_scale_id,
      original_scale_name,
      raw_result,
      overall_numeric_value,
      capture_method
    )
    select
      '00000000-0000-0000-0000-000000004002',
      'clerk_stage4_a',
      qualification_systems.id,
      'QA',
      'International Baccalaureate Diploma',
      qualification_systems.awarding_body_id,
      'completed',
      2026,
      'final',
      qualification_grading_scales.id,
      'IB Diploma total points',
      '36',
      36,
      'registry_selection'
    from public.qualification_systems
    join public.qualification_grading_scales
      on qualification_grading_scales.qualification_system_id =
        qualification_systems.id
    where qualification_systems.code = 'IB_DIPLOMA'
      and qualification_grading_scales.code = 'IB_TOTAL'
  $$,
  'a known qualification stores a result on its native scale'
);

select throws_matching(
  $$
    insert into public.applicant_secondary_credentials (
      user_id,
      claimed_qualification_system_id,
      diploma_country_code,
      exact_credential_name,
      awarding_body_unknown,
      completion_status,
      graduation_year,
      result_kind,
      overall_grading_scale_id,
      original_scale_name,
      raw_result,
      overall_numeric_value
    )
    select
      'clerk_stage4_a',
      ib.id,
      'QA',
      'Cross-scale claim',
      true,
      'completed',
      2026,
      'final',
      abitur_scale.id,
      'Incorrect scale',
      '1.5',
      1.5
    from public.qualification_systems as ib
    cross join public.qualification_grading_scales as abitur_scale
    join public.qualification_systems as abitur
      on abitur.id = abitur_scale.qualification_system_id
    where ib.code = 'IB_DIPLOMA'
      and abitur.code = 'DE_ABITUR'
      and abitur_scale.code = 'ABITUR_OVERALL'
  $$,
  '.+must belong to the selected qualification.+',
  'cross-scale applicant results are rejected'
);

select lives_ok(
  $$
    insert into public.applicant_secondary_credentials (
      id,
      user_id,
      claimed_qualification_system_id,
      diploma_country_code,
      exact_credential_name,
      awarding_body_id,
      completion_status,
      graduation_year,
      result_kind,
      original_scale_name,
      raw_result,
      capture_method,
      applicant_confirmed_at
    )
    select
      '00000000-0000-0000-0000-000000004003',
      'clerk_stage4_a',
      qualification_systems.id,
      'QA',
      'AI-extracted IB Diploma',
      qualification_systems.awarding_body_id,
      'completed',
      2026,
      'final',
      'Raw extraction',
      'Diploma awarded',
      'ai_extracted',
      statement_timestamp()
    from public.qualification_systems
    where code = 'IB_DIPLOMA'
  $$,
  'confirmed AI extraction may be stored as raw evidence'
);

select throws_matching(
  $$
    insert into public.applicant_credential_mappings (
      credential_id,
      user_id,
      qualification_system_id,
      review_state,
      confidence,
      mapping_method
    )
    select
      '00000000-0000-0000-0000-000000004003',
      'clerk_stage4_a',
      id,
      'verified',
      'high',
      'exact_registry_selection'
    from public.qualification_systems
    where code = 'IB_DIPLOMA'
  $$,
  '.+AI-extracted credentials require human review.+',
  'AI extraction cannot silently approve a qualification mapping'
);

select * from finish();
rollback;
