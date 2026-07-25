-- MANUAL BREAK-GLASS ROLLBACK ONLY
--
-- This rollback preserves every catalog and evidence row. It deliberately
-- fails closed: curated rows are demoted and new catalog relations are removed
-- from client roles, but no generated legacy claim is made public again.
--
-- Review a schema dump and row counts before execution. This file is outside
-- supabase/migrations so normal migration tooling cannot run it accidentally.

begin;
set constraints all deferred;

update public.programs
set
  catalog_status = 'archived',
  is_active = false,
  archived_at = coalesce(archived_at, statement_timestamp()),
  archive_reasons = case
    when 'stage_3_rollback' = any (archive_reasons)
      then archive_reasons
    else array_append(archive_reasons, 'stage_3_rollback')
  end
where catalog_status in ('verified_matchable', 'discovery_only');

update public.universities
set
  catalog_status = 'draft',
  is_active = false,
  archived_at = coalesce(archived_at, statement_timestamp()),
  archive_reasons = case
    when 'stage_3_rollback' = any (archive_reasons)
      then archive_reasons
    else array_append(archive_reasons, 'stage_3_rollback')
  end
where catalog_status = 'verified';

revoke all on table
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
  public.catalog_verification_events,
  public.university_redirects,
  public.program_redirects
from public, anon, authenticated;

commit;
