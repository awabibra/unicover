# Stage 2: MVP degree and destination scope

## Canonical contract

UniOS exposes Bachelor programs only. Destination universities are limited to
Europe, Asia, Africa, and Pacific. Applicant citizenship, residency, diploma
origin, and qualification system remain global.

Migration `20260724173306_stage_2_scope_taxonomy.sql` makes geography
identifier-based:

- `country_taxonomy` contains 249 ISO alpha-2/alpha-3/numeric assignments with
  UN M49 region and subregion metadata.
- `destination_allowed` is explicit rather than inferred from labels.
- Pacific is exactly AU, NZ, FJ, KI, MH, FM, NR, PW, PG, WS, SB, TO, TV, and
  VU.
- Russia is Europe. Türkiye, Cyprus, Armenia, Azerbaijan, Georgia, and
  Kazakhstan are Asia. Egypt is Africa. UK and Ireland are Europe.
- Cook Islands, Niue, other Pacific territories, and every Americas/Caribbean
  entry remain valid applicant identifiers but are not destinations.
- Taiwan uses ISO TW/TWN/158 and an explicit Eastern Asia mapping because it is
  absent from the downloaded UN M49 table.

Runtime filtering and joins use `universities.country_code`; the legacy
`universities.country`, `user_profiles.citizenship`, and
`user_profiles.residency` fields are compatibility-only and are not used for
scope decisions or new application writes.

## Reversible production impact

The migration contains no `DELETE` or `TRUNCATE`. Its expected impact against
the 2026-07-24 live preflight is:

| Object | Before | Active after | Archived after |
| --- | ---: | ---: | ---: |
| Universities | 392 | 259 | 133 |
| Programs | 1,025 | 259 | 766 |

The 133 universities are 84 excluded-destination institutions plus 49
allowed-region institutions without a Bachelor program. The 766 programs are
705 Master's/PhD records plus 61 Bachelor records at excluded destinations.
Rows remain available to trusted maintenance through the server-only service
role. Archival state is recorded in `is_active`, `archived_at`, and
`archive_reasons`.

RLS repeats the scope boundary for anonymous and authenticated Data API calls.
Related profiles, sources, intelligence, scholarships, and saved pipeline rows
are visible only when their parent university/program remains in scope.
Country taxonomy reads remain global for applicant inputs.

## Application boundary

- Catalog queries require active universities, allowed canonical countries,
  active Bachelor programs, and at least one returned Bachelor program.
- Region maps and filters use `destination_region`; no country-name fallback
  exists.
- University detail routes resolve through a server-side scoped query and call
  `notFound()` for excluded, archived, or unknown IDs.
- Citizenship, residency, and diploma origin selectors persist ISO alpha-2
  codes.
- Dashboard, wishlist/pipeline mock state, matching/results, and unavailable
  tool stubs redirect to the coming-soon surface.
- Historical mock dashboard/pipeline code is retained only under
  `archive/legacy-foundation/stage-2-mvp-surfaces/`, which production checks
  exclude.

## Verification

Run application and static leakage gates:

```sh
npm run test:scope
npm run typecheck
npm run lint
npm run build
```

Run clean-database gates on a machine with Docker Desktop:

```sh
supabase start
supabase db reset --local
supabase db lint --local --level error --fail-on error
supabase test db
```

Before linked rollout:

```sh
supabase db dump --linked --schema public --schema-only
supabase db push --linked --dry-run --include-all
```

After rollout:

```sh
supabase gen types typescript --linked
supabase db lint --linked --level error --fail-on error
```

The committed pgTAP suites cover taxonomy edge cases, the exact Pacific set,
RLS coverage, Data API grants, Clerk ownership, canonical FKs, lifecycle
constraints, active-write enforcement, direct query leakage, empty-university
leakage, and cached excluded pipeline rows.

ESLint currently reports zero errors and three non-blocking
`@next/next/no-img-element` warnings: two map detail images and one university
detail hero image. These dynamic remote images require an image-domain/loader
product decision and do not affect the scope or security boundary.

## Rollout guard

Do not apply the linked migration until the fresh reset, database lint, pgTAP,
application tests, typecheck, lint, and build gates pass. Stage 2 deliberately
includes reversible production-row metadata updates, so a dry-run alone is not
enough to authorize rollout.

## Rollback

1. Stop the application deployment.
2. Capture current row counts and a schema-only dump.
3. Revert the Stage 2 application changes.
4. Review and manually run
   `supabase/rollback/20260724173306_stage_2_scope_taxonomy.sql`.
5. Verify anonymous catalog counts and Clerk ownership before restoring
   traffic.

The rollback script reopens preserved catalog rows and restores the Stage 1
visibility matrix. It does not delete the taxonomy or canonical columns.
Application code must be reverted separately. No production row restoration is
required because Stage 2 never deletes catalog or applicant records.
