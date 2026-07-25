-- MANUAL BREAK-GLASS ROLLBACK ONLY
--
-- This reverses Stage 2 visibility and lifecycle enforcement without deleting
-- taxonomy, catalog, or applicant rows. It preserves the additive ISO columns
-- and country table so the rollback itself does not destroy data.
--
-- Review live counts and take a schema-only dump before execution. This file is
-- deliberately outside supabase/migrations and cannot run during db push.

begin;

drop trigger if exists enforce_university_destination_scope
  on public.universities;
drop trigger if exists enforce_program_scope
  on public.programs;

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

alter table public.universities
  drop constraint if exists universities_archive_state_check;
alter table public.programs
  drop constraint if exists programs_archive_state_check,
  drop constraint if exists programs_active_bachelors_check;

-- Restore every preserved row to pre-Stage-2 lifecycle state. This changes
-- archival metadata only; no row is inserted or deleted.
update public.universities
set
  is_active = true,
  archived_at = null,
  archive_reasons = '{}'::text[];

update public.programs
set
  is_active = true,
  archived_at = null,
  archive_reasons = '{}'::text[];

alter table public.programs
  add constraint programs_degree_level_bachelors_check
  check (degree_level = 'Bachelor''s') not valid;

create policy country_taxonomy_read
on public.country_taxonomy
for select
to anon, authenticated
using (true);

create policy catalog_read_universities
on public.universities
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.country_taxonomy
    where country_taxonomy.iso_alpha2 = universities.country_code
      and (
        country_taxonomy.destination_allowed
        or country_taxonomy.iso_alpha2 = any (array['CK', 'NU'])
      )
  )
);

create policy catalog_read_programs
on public.programs
for select
to anon, authenticated
using (
  degree_level = 'Bachelor''s'
  and exists (
    select 1
    from public.universities
    join public.country_taxonomy
      on country_taxonomy.iso_alpha2 = universities.country_code
    where universities.id = programs.university_id
      and (
        country_taxonomy.destination_allowed
        or country_taxonomy.iso_alpha2 = any (array['CK', 'NU'])
      )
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
    join public.country_taxonomy
      on country_taxonomy.iso_alpha2 = universities.country_code
    where universities.id = scholarships.university_id
      and (
        country_taxonomy.destination_allowed
        or country_taxonomy.iso_alpha2 = any (array['CK', 'NU'])
      )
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
    join public.country_taxonomy
      on country_taxonomy.iso_alpha2 = universities.country_code
    where universities.id = university_profiles.university_id
      and (
        country_taxonomy.destination_allowed
        or country_taxonomy.iso_alpha2 = any (array['CK', 'NU'])
      )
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
    join public.country_taxonomy
      on country_taxonomy.iso_alpha2 = universities.country_code
    where universities.id = university_sources.university_id
      and (
        country_taxonomy.destination_allowed
        or country_taxonomy.iso_alpha2 = any (array['CK', 'NU'])
      )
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
    join public.country_taxonomy
      on country_taxonomy.iso_alpha2 = universities.country_code
    where programs.id = program_intelligence.program_id
      and programs.degree_level = 'Bachelor''s'
      and (
        country_taxonomy.destination_allowed
        or country_taxonomy.iso_alpha2 = any (array['CK', 'NU'])
      )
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
with check (user_id = (select auth.jwt() ->> 'sub'));

create policy user_pipelines_delete_own
on public.user_pipelines
for delete
to authenticated
using (user_id = (select auth.jwt() ->> 'sub'));

drop function if exists private.enforce_university_destination_scope();
drop function if exists private.enforce_program_scope();
drop function if exists private.is_active_bachelor_program(uuid);
drop function if exists private.is_active_destination_university(uuid);

commit;
