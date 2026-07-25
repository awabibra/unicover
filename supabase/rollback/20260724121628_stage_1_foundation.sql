-- MANUAL BREAK-GLASS ROLLBACK ONLY
--
-- This restores the pre-Stage-1 RLS policies and Data API grants captured from
-- the linked production project on 2026-07-24. It intentionally performs no row
-- DML and leaves additive tables, constraints, foreign keys, indexes, and the
-- private country helper in place because those changes are backward-compatible.
--
-- Review and execute this file manually; it is deliberately outside
-- supabase/migrations so a normal `supabase db push` can never run it.
--
-- The deleted match_unicover_programs RPC is intentionally NOT recreated. Its
-- body referenced deleted columns and could not execute. Recover its exact
-- preflight definition from the schema inventory only if a separate emergency
-- decision explicitly accepts that broken behavior.

begin;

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
drop policy if exists user_profiles_select_own
  on public.user_profiles;
drop policy if exists user_profiles_insert_own
  on public.user_profiles;
drop policy if exists user_profiles_update_own
  on public.user_profiles;
drop policy if exists user_pipelines_select_own
  on public.user_pipelines;
drop policy if exists user_pipelines_insert_own
  on public.user_pipelines;
drop policy if exists user_pipelines_delete_own
  on public.user_pipelines;

create policy "Public SELECT for anon and authenticated roles on program_intel"
  on public.program_intelligence
  for select
  to public
  using (true);

create policy "Public SELECT for anon and authenticated roles on university_pr"
  on public.university_profiles
  for select
  to public
  using (true);

create policy "Public SELECT for anon and authenticated roles on university_so"
  on public.university_sources
  for select
  to public
  using (true);

create policy "Select user_profiles"
  on public.user_profiles
  for select
  to public
  using (id = (auth.jwt() ->> 'sub'));

create policy "Insert user_profiles"
  on public.user_profiles
  for insert
  to public
  with check (id = (auth.jwt() ->> 'sub'));

create policy "Update user_profiles"
  on public.user_profiles
  for update
  to public
  using (id = (auth.jwt() ->> 'sub'));

create policy "Select user_pipelines"
  on public.user_pipelines
  for select
  to public
  using (user_id = (auth.jwt() ->> 'sub'));

create policy "Insert user_pipelines"
  on public.user_pipelines
  for insert
  to public
  with check (user_id = (auth.jwt() ->> 'sub'));

create policy "Delete user_pipelines"
  on public.user_pipelines
  for delete
  to public
  using (user_id = (auth.jwt() ->> 'sub'));

alter table public.universities disable row level security;
alter table public.programs disable row level security;
alter table public.scholarships disable row level security;

grant all privileges on all tables in schema public
  to anon, authenticated, service_role;
grant usage, select, update on all sequences in schema public
  to anon, authenticated, service_role;

alter default privileges for role postgres in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant usage, select, update on sequences to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant execute on functions to anon, authenticated, service_role;

commit;
