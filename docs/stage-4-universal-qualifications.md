# Stage 4 — Universal Bachelor Applicant and Qualification Model

## Outcome

Stage 4 replaces UniOS's fixed-curriculum and universal-score assumptions with
qualification-native applicant evidence. The implementation is local only:
no linked migration was pushed and no live Supabase row was inserted, updated,
deleted, or archived.

The ordered migration is
`20260725104858_stage_4_universal_qualifications.sql`. It follows the Stage 1–3
checkpoint commit `133a7fa`.

## Canonical model

The registry now separates:

- official qualification sources and awarding bodies;
- exact qualifications, country applicability, and sourced aliases;
- overall and subject grading scales with explicit direction;
- ordinal grade bands and qualification-specific subject levels;
- secondary-school subjects, which remain separate from the program ISCED
  taxonomy;
- language and standardized assessments, score scales, and components;
- recognition-only equivalencies with jurisdiction, date, evidence, review
  state, and confidence.

The active sourced fixtures are IB Diploma, Cambridge International A Levels,
German Abitur, French Baccalauréat, Qatar Secondary School Certificate, Ghana
WASSCE, and Bhutan Class XII. The generic `NATIONAL_OTHER` and
`US_HIGH_SCHOOL` definitions are archived. Unknown or locally named diplomas
use the raw applicant path instead.

Applicant data is normalized into secondary credentials, credential subjects,
assessment attempts, component scores, and protected mapping decisions.
Credentials retain their exact name, ISO diploma country, original scale,
verbatim result, awarding-body fallback, status, year, school details, and
capture method.

Legacy profile columns remain physically present for rollback compatibility,
but active production writes no longer use `curriculum`, `academic_score`,
`academic_grades`, `baseline_gpa`, `strongest_subjects`,
`formal_english_cert`, `standardized_test`, or the flat diploma country.

## Requirement and evaluation rules

The four Stage 3 requirement leaf tables are preserved as
`private.legacy_stage3_*`. The public requirement model now supports:

- one alternative route per qualification and route code;
- qualification-native overall thresholds and credential-award rules;
- ordered grade profiles such as AAB;
- grouped subject and level requirements;
- alternative language and standardized assessments, including component
  thresholds;
- age and residency applicability.

Cross-table triggers reject a scale, grade band, level, component, or test that
does not belong to its parent qualification or assessment. Numeric values and
thresholds must stay inside their native scale. Publication validation prevents
an incomplete, described-only, unsourced, or internally inconsistent route
from making a program `verified_matchable`.

The deterministic evaluator returns rule-level `meets`,
`provisionally_meets`, `does_not_meet`, `needs_review`, or
`insufficient_data`. It never ranks programs and never converts between
scales. Predicted or in-progress passing evidence is provisional. Unknown and
provisionally mapped credentials remain relevant and prevent a false rejection.
A definitive rejection occurs only when the available relevant verified routes
explicitly fail.

The authenticated server action evaluates only a public
`verified_matchable` Bachelor program and only the current Clerk subject's
evidence. The current profile has an age bracket rather than an exact age, so
age-restricted rules safely return `insufficient_data` until exact age evidence
is available.

## Security model

Every new public table has RLS enabled and explicit grants:

- anonymous and authenticated roles can select only active, verified,
  officially sourced reference data;
- authenticated applicants can CRUD only their own credentials, subjects,
  assessment attempts, and component scores;
- applicants can select, but cannot insert, update, or delete, their mapping
  decisions;
- registry, equivalency, verification, mapping, and program-rule writes are
  service-role-only;
- every ownership policy uses the Clerk `sub` claim in both `USING` and
  `WITH CHECK` where the operation supports them;
- foreign-key and ownership columns are indexed;
- no service-role key is used by the eligibility action or browser code.

AI extraction is represented only as a typed draft/capture method. No upload or
model call was added. AI-origin data requires applicant confirmation and the
database prevents it from receiving an automatic verified mapping.

## Migration impact

The migration performs no DML against universities, programs, profiles,
pipelines, or existing applicant rows.

Reference DML is limited to:

- inserting or aligning official qualification and assessment fixtures;
- setting the seven exact sourced fixtures active and verified;
- setting `NATIONAL_OTHER` and `US_HIGH_SCHOOL` inactive and archived.

Existing Stage 3 requirement rows are moved, not deleted. New applicant tables
start empty. The generated TypeScript `Database` surface was aligned to the
canonical migration locally; regeneration from a reset database remains part
of the Docker-backed gate.

## Verification

Application and deterministic regression gates:

```sh
npm run test:scope
npm run test:catalog
npm run test:qualifications
npm run typecheck
npm run lint
npm run build
```

Fresh database and security gates:

```sh
supabase start
supabase db reset --local
supabase db lint --local
supabase test db
supabase gen types typescript --local > /tmp/unicover-database.generated.ts
diff -u src/types/database.generated.ts /tmp/unicover-database.generated.ts
```

Docker Desktop, Colima, Podman, and OrbStack were not available during
implementation. The database reset, lint, pgTAP, and generated-type diff
therefore remain environment-blocked and must run before any rollout. The
application typecheck, lint, build, and Stage 2–4 TypeScript regressions do not
depend on Docker.

Before a future linked rollout:

```sh
supabase db dump --linked --schema-only --file /tmp/unicover-pre-stage4.sql
supabase db push --linked --dry-run
```

Repeat live table counts and grants/policies inventory, review the combined
pending Stage 2–4 migration impact, and obtain explicit approval. Do not run a
linked push as part of Stage 4.

## Rollback

Feature rollback is a Git revert of the Stage 4 onboarding route plus the
manual write-quarantine script at
`supabase/rollback/20260725104858_stage_4_universal_qualifications.sql`.
The script revokes new applicant writes but preserves applicant reads and every
normalized row.

A physical schema rollback is permitted only before production Stage 4 writes,
or after an explicitly approved export. Restore the pre-rollout schema dump in
that case. The checked-in rollback deliberately contains no `DROP`, `DELETE`,
`TRUNCATE`, or applicant-data mutation.
