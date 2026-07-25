# Stage 3: trustworthy Bachelor catalog

## Outcome

Migration `20260724222641_stage_3_trustworthy_catalog.sql` introduces the
canonical, source-backed catalog. It is ordered after the Stage 1 foundation
and Stage 2 ISO scope migration.

The migration is intentionally reversible and performs no `DELETE` or
`TRUNCATE`. It archives all 1,025 generated legacy programs, moves the 259
in-scope university candidates to draft, keeps 133 excluded universities
archived, and resolves two confirmed duplicate identities with redirects.
No incomplete legacy record is automatically promoted.

The linked project remains unchanged during implementation. Its migration
history currently contains Stage 1 only; Stage 2 and Stage 3 are pending.

## Canonical model

The existing `universities` and `programs` tables remain stable identity
anchors. Stage 3 adds explicit lifecycle, official URLs, origin, and
verification fields, then normalizes:

- institution aliases and duplicate redirects;
- UNESCO ISCED-F subjects and program teaching languages;
- offerings, study mode, campus, duration, and active intakes;
- international cost periods and required fee items;
- applicant qualification systems and multiple requirement sets;
- academic, subject, language, test, age, and residency requirements; and
- official sources, claim-level evidence, and append-only verification events.

Publication triggers prevent a university or program from entering a public
status until its required fields and official evidence exist. A
`discovery_only` program is visible but is never match-compatible.
`verified_matchable` is reserved for complete admissions, application,
offering, intake, and international cost data.

## Production boundary

Production catalog reads use only the normalized source-backed tables. Legacy
AI narrative, generated source, program intelligence, and scholarships tables
remain stored for audit but have no anonymous or authenticated Data API grants
or policies.

Anonymous and authenticated clients can read only:

- verified destination universities and their aliases;
- `verified_matchable` or `discovery_only` Bachelor programs;
- public subject, language, offering, intake, cost, and requirement rows tied
  to those programs; and
- safe canonical redirects and global qualification identifiers.

The catalog query resolves duplicate IDs server-side, verifies ISO destination
scope and lifecycle state, and does not fall back to static or AI-generated
fields. Direct detail routes return not found for unavailable IDs and redirect
preserved duplicate IDs to the verified canonical ID.

## Offline curation boundary

`data/catalog/catalog.json` is a reviewable, validation-only import manifest.
It starts empty because the live baseline has no source-complete program. The
offline schema rejects incomplete public records and checks the same
discovery/matchable distinction as the database. No package command pushes or
writes linked Supabase data.

See `docs/catalog-quality.md` for baseline metrics, duplicate disposition, and
remaining coverage gaps.

## Verification

Application and manifest gates:

```sh
npm run catalog:validate
npm run catalog:audit
npm run test:scope
npm run test:catalog
npm run typecheck
npm run lint
npm run build
```

Clean-database gates, on a machine with Docker Desktop:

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

Apply Stage 2 before Stage 3. After an explicitly approved rollout:

```sh
supabase gen types typescript --linked
supabase db lint --linked --level error --fail-on error
```

Then verify anonymous reads return no legacy rows and test a reviewed
`discovery_only` and `verified_matchable` fixture through REST. Matching itself
remains unavailable in this stage.

## Migration impact

Expected row-state impact against the live baseline:

| Object | Stored before | Public after | Preserved non-public |
| --- | ---: | ---: | ---: |
| Universities | 392 | 0 | 392 |
| Programs | 1,025 | 0 | 1,025 |

This fail-closed state remains until a separately reviewed official-source
cohort is added. New normalized rows are taxonomy/reference records only; no
real university or program claim is inserted.

## Rollback

1. Stop catalog traffic and capture a schema-only dump plus row counts.
2. Revert the Stage 3 application deployment.
3. Review and manually run
   `supabase/rollback/20260724222641_stage_3_trustworthy_catalog.sql`.
4. Verify all curated programs are archived and anonymous reads are empty.

The rollback deliberately fails closed. It demotes any curated rows and revokes
client access to new catalog relations, while retaining all catalog, evidence,
redirect, and verification history. It does not re-expose generated legacy
claims. Restoring Stage 2 generated visibility would require a separate,
explicit product/security decision.
