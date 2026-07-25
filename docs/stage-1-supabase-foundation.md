# Stage 1: Supabase foundation

## Outcome

Migration `20260724121628_stage_1_foundation.sql` is the canonical UniOS
schema. It can create the eight public application tables on an empty database
and applies additively to the production shape that existed on 2026-07-24.

The migration was applied to linked project `kdmakkhqvtcbjlybcryg` on
2026-07-24. It contains no catalog or user-row `INSERT`, `UPDATE`, `DELETE`, or
`TRUNCATE` statements. Production row counts were identical before and after:

| Table | Rows |
| --- | ---: |
| universities | 392 |
| programs | 1,025 |
| scholarships | 0 |
| university_profiles | 22 |
| university_sources | 67 |
| program_intelligence | 81 |
| user_profiles | 0 |
| user_pipelines | 0 |

Legacy catalog rows remain stored. RLS hides 84 unsupported-destination
universities and 705 non-Bachelor programs from normal clients. Anonymous live
REST verification returned 308 universities and 259 Bachelor programs, with no
program whose university was absent from the visible set.

## Canonical boundaries

- Product degree level: Bachelor's only.
- Destination regions: Europe, Asia, Africa, and the Pacific.
- Applicant citizenship and qualification system: unrestricted.
- Matching, pathways, and new onboarding: not implemented in this stage.
- Production catalog source: Supabase.

`private.is_supported_destination_country(text)` is the shared immutable
country classifier for constraints and policies. Constraints reject unsupported
new university and program writes. The two catalog constraints remain `NOT
VALID` on production because preserved legacy rows violate them; a clean
database validates them during migration.

All eight public tables have RLS enabled. Catalog policies expose only
supported universities, Bachelor programs, and related intelligence.
Authenticated ownership policies compare `auth.jwt()->>'sub'` with Clerk user
IDs and protect both the visible row and an updated row through `WITH CHECK`.

Data API grants are deliberately narrower than RLS:

| Role | Allowed table operations |
| --- | --- |
| `anon` | `SELECT` on the six catalog/intelligence tables |
| `authenticated` | catalog `SELECT`; own-profile `SELECT`, `INSERT`, `UPDATE`; own-pipeline `SELECT`, `INSERT`, `DELETE` |
| `service_role` | explicit server-side `SELECT`, `INSERT`, `UPDATE`, `DELETE` |

The service-role key is read only by the server-only client and has no
publishable-key fallback. Browser and authenticated server clients use generated
database types. Clerk session tokens are supplied through the Supabase
`accessToken` callback.

## Repository cleanup

The conflicting migrations, seeds, static university data, matching engine, and
destructive ingestion/research utilities are preserved under
`archive/legacy-foundation/`. They are excluded from TypeScript and ESLint and
are not reachable through package scripts or production imports.

Map, dashboard, and university-detail catalog reads now use the typed Supabase
catalog module. Matching and result entry points route to the existing
coming-soon page. Degree state is Bachelor's-only and destination choices use
the four supported regions.

## Live migration impact

The live migration:

- established the first Supabase migration-history entry;
- enabled RLS on the three catalog tables that lacked it and replaced all
  policies with twelve role-scoped policies;
- narrowed table, sequence, function, and future-object grants;
- restored `user_pipelines.university_id` referential integrity;
- added foreign-key and filter indexes;
- added non-destructive contract constraints;
- dropped the broken `match_unicover_programs` RPC; and
- preserved every production row.

The preflight schema/grant/policy inventory is retained for this execution at
`/private/tmp/unicover-stage1-preflight-inventory.json`. A full `pg_dump`
could not be captured because Docker was unavailable in the execution
environment.

## Verification

Application checks executed successfully:

```sh
npm run typecheck
npm run lint
npm run build
```

TypeScript passed. ESLint passed with no errors and four non-blocking existing
`@next/next/no-img-element` optimization warnings. The production Next.js build
passed.

Live checks executed successfully:

```sh
supabase db push --linked --dry-run --include-all
supabase db push --linked --include-all --yes
supabase gen types typescript --linked > src/types/database.generated.ts
supabase db lint --linked --level error --fail-on error
```

The postflight inventory confirmed:

- all eight tables have RLS enabled;
- twelve policies use explicit `anon` or `authenticated` roles;
- FK constraints and supporting indexes exist;
- the stale RPC is absent;
- there are no privileged functions in `public`;
- anonymous profile access is rejected; and
- all production row counts are unchanged.

The linked security advisor completed with zero errors. Six performance
warnings remain. They are `auth_rls_initplan` warnings even though the live
policy expressions already use the advisor's cached form,
`(select auth.jwt()->>'sub')`; the inspected policies are correct. Eight
informational unused-index notices are expected for newly created indexes until
production traffic exercises them.

Run the clean-database gates on a machine with Docker Desktop:

```sh
supabase start
supabase db reset --local
supabase db lint --local
supabase test db
```

These four local gates could not be executed in the implementation environment
because the Docker command was unavailable. The pgTAP suite contains 23 checks
covering schema, RLS, grants, Clerk ownership, `WITH CHECK`, contract filters,
FK/index presence, and removal of the stale RPC.

## Clerk rollout check

Local Supabase configuration declares the existing Clerk issuer as a
third-party auth provider. The live dashboard setting and a real Clerk-session
profile upsert could not be verified because the available browser had no
authenticated Supabase dashboard session and production has no test user rows.
Before calling the live authentication gate closed:

1. confirm the Clerk issuer is enabled under Supabase Authentication >
   Third-party Auth;
2. sign into UniOS with a real Clerk user;
3. upsert and select that user's profile;
4. verify a second Clerk subject cannot select or mutate it.

This check must not use the service-role client.

## Rollback

Stage 1 does not require row restoration. The preferred rollback is:

1. stop application rollout;
2. revert the application commit;
3. review and manually execute
   `supabase/rollback/20260724121628_stage_1_foundation.sql`;
4. verify the restored grant/policy inventory against the preflight capture.

The reversal script restores the pre-Stage-1 policies, three catalog-table RLS
states, broad role grants, and `postgres` default grants. It intentionally
retains additive constraints, indexes, the repaired foreign key, and the private
helper. It intentionally does not recreate the broken matching RPC.

The rollback file is outside `supabase/migrations` so normal migration tooling
cannot execute it accidentally.
