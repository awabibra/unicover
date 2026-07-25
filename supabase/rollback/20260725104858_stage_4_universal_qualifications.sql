-- MANUAL FEATURE ROLLBACK / WRITE QUARANTINE ONLY
--
-- This script intentionally preserves normalized credentials, assessments,
-- mappings, registries, equivalencies, and program requirements. It performs
-- no DML and drops no schema objects. Pair it with a Git revert of the Stage 4
-- onboarding route to stop new normalized writes while retaining applicant
-- access to data already collected.
--
-- A physical schema rollback is allowed only before any Stage 4 production
-- writes, or after an explicitly approved export. Use the pre-rollout
-- schema-only dump for that operation; do not extend this file with DROP or
-- DELETE statements.

begin;

revoke insert, update, delete on table
  public.applicant_secondary_credentials,
  public.applicant_credential_subjects,
  public.applicant_assessment_attempts,
  public.applicant_assessment_scores
from authenticated;

-- Existing applicants retain read access to their own rows through RLS.
grant select on table
  public.applicant_secondary_credentials,
  public.applicant_credential_subjects,
  public.applicant_assessment_attempts,
  public.applicant_assessment_scores,
  public.applicant_credential_mappings
to authenticated;

commit;
