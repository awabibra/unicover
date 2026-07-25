begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(23);

select ok(
  (
    select count(*) = 9
    from pg_class
    join pg_namespace on pg_namespace.oid = pg_class.relnamespace
    where pg_namespace.nspname = 'public'
      and pg_class.relkind = 'r'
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
  'all canonical public tables exist'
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
  'RLS is enabled on every exposed table'
);

select ok(
  (select destination_allowed from public.country_taxonomy where iso_alpha2 = 'FR'),
  'Europe is supported'
);
select ok(
  (select destination_allowed from public.country_taxonomy where iso_alpha2 = 'JP'),
  'Asia is supported'
);
select ok(
  (select destination_allowed from public.country_taxonomy where iso_alpha2 = 'KE'),
  'Africa is supported'
);
select ok(
  (
    select destination_allowed and destination_region = 'Pacific'
    from public.country_taxonomy
    where iso_alpha2 = 'AU'
  ),
  'Pacific destinations are supported'
);
select ok(
  not (
    select destination_allowed
    from public.country_taxonomy
    where iso_alpha2 = 'US'
  ),
  'the Americas are not supported destinations'
);

select ok(
  not exists (
    select 1
    from pg_proc
    join pg_namespace on pg_namespace.oid = pg_proc.pronamespace
    where pg_namespace.nspname = 'public'
      and pg_proc.proname = 'match_unicover_programs'
  ),
  'the stale matching RPC is absent'
);

select ok(
  exists (
    select 1
    from pg_constraint
    where conrelid = 'public.user_pipelines'::regclass
      and contype = 'f'
      and confrelid = 'public.universities'::regclass
  ),
  'user_pipelines has its universities foreign key'
);

select ok(
  exists (
    select 1
    from pg_indexes
    where schemaname = 'public'
      and tablename = 'user_pipelines'
      and indexdef like '%(university_id)%'
  ),
  'user_pipelines university foreign key is indexed'
);

select ok(
  (
    select
      exists (
        select 1
        from information_schema.role_table_grants
        where table_schema = 'public'
          and table_name = 'universities'
          and grantee = 'anon'
          and privilege_type = 'SELECT'
      )
      and exists (
        select 1
        from information_schema.role_table_grants
        where table_schema = 'public'
          and table_name = 'programs'
          and grantee = 'anon'
          and privilege_type = 'SELECT'
      )
      and not exists (
        select 1
        from information_schema.role_table_grants
        where table_schema = 'public'
          and table_name = any (
            array[
              'scholarships',
              'university_profiles',
              'university_sources',
              'program_intelligence',
              'catalog_sources',
              'catalog_evidence',
              'catalog_verification_events'
            ]
          )
          and grantee = 'anon'
      )
  ),
  'anon can read the canonical catalog but not legacy AI or private evidence'
);

select ok(
  not exists (
    select 1
    from information_schema.role_table_grants
    where table_schema = 'public'
      and grantee = 'anon'
      and privilege_type <> 'SELECT'
  ),
  'anon has no catalog write grants'
);

select ok(
  (
    select array_agg(privilege_type order by privilege_type)
    from information_schema.role_table_grants
    where table_schema = 'public'
      and table_name = 'user_profiles'
      and grantee = 'authenticated'
  ) = array['INSERT', 'SELECT', 'UPDATE'],
  'authenticated has the intended user_profiles grants'
);

select ok(
  (
    select array_agg(privilege_type order by privilege_type)
    from information_schema.role_table_grants
    where table_schema = 'public'
      and table_name = 'user_pipelines'
      and grantee = 'authenticated'
  ) = array['DELETE', 'INSERT', 'SELECT'],
  'authenticated has the intended user_pipelines grants'
);

select ok(
  (
    select bool_and(
      roles <@ array['anon', 'authenticated']::name[]
    )
    from pg_policies
    where schemaname = 'public'
  ),
  'all policies are explicitly role-scoped'
);

select ok(
  (
    select with_check is not null
    from pg_policies
    where schemaname = 'public'
      and tablename = 'user_profiles'
      and policyname = 'user_profiles_update_own'
  ),
  'profile updates have WITH CHECK protection'
);

insert into public.universities (id, slug, name, country, country_code, city)
values (
  '00000000-0000-0000-0000-000000000001',
  'stage1-france',
  'Stage 1 France',
  'France',
  'FR',
  'Paris'
);

insert into public.programs (
  id,
  university_id,
  title,
  degree_level
)
values (
  '00000000-0000-0000-0000-000000000011',
  '00000000-0000-0000-0000-000000000001',
  'Stage 1 Bachelor',
  'Bachelor''s'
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
      '00000000-0000-0000-0000-000000000012',
      '00000000-0000-0000-0000-000000000001',
      'Stage 1 Master',
      'Master''s',
      'verified_matchable'
    )
  $$,
  '.+',
  'new advanced-degree programs are rejected'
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
      '00000000-0000-0000-0000-000000000003',
      'stage1-canada',
      'Stage 1 Canada',
      'Canada',
      'CA',
      'Toronto',
      'verified'
    )
  $$,
  '.+',
  'new Americas universities are rejected'
);

set local role anon;

select is(
  (select count(*) from public.universities),
  0::bigint,
  'anon cannot see unverified university drafts'
);

select is(
  (select count(*) from public.programs),
  0::bigint,
  'anon cannot see unverified program drafts'
);

reset role;
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"clerk_stage1_user","role":"authenticated"}',
  true
);

insert into public.user_profiles (id, degree_level)
values ('clerk_stage1_user', 'Bachelor''s');

select is(
  (select count(*) from public.user_profiles),
  1::bigint,
  'a Clerk subject can insert and select its own profile'
);

select throws_matching(
  $$
    update public.user_profiles
    set id = 'different_clerk_user'
    where id = 'clerk_stage1_user'
  $$,
  '.+',
  'profile updates cannot transfer ownership'
);

select throws_matching(
  $$
    insert into public.user_profiles (id, degree_level)
    values ('different_clerk_user', 'Bachelor''s')
  $$,
  '.+',
  'a Clerk subject cannot insert another profile'
);

select * from finish();
rollback;
