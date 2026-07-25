# Stage 3 catalog quality report

## Result

Stage 3 adopts a trust-first baseline: **zero legacy programs are promoted**.
The existing corpus is useful for discovery research, but it does not contain
the official program-level evidence required for publication.

The checked-in import manifest therefore starts at 0 verified universities,
0 discovery-only programs, and 0 matchable programs. This is an intentional
coverage gap, not an implicit quality pass.

## Read-only live baseline

Measured against linked project `kdmakkhqvtcbjlybcryg` on 2026-07-25, before
applying Stage 2 or Stage 3:

| Metric | Count |
| --- | ---: |
| Universities | 392 |
| Programs | 1,025 |
| Bachelor's / Master's / PhD | 320 / 547 / 158 |
| Stage 1 client-visible universities | 308 |
| In-scope Bachelor university/program candidates | 259 / 259 |
| In-scope candidates missing international tuition | 250 |
| In-scope candidates missing curriculum mappings | 236 |
| Universities with placeholder city `Unknown` | 392 |
| Universities missing either coordinate | 51 |
| Legacy source rows / rows with a URL | 67 / 64 |
| Source rows labelled `Official Website` | 21 |

Legacy `admission_requirements`, instruction language, duration, and intake
fields are populated on many rows, but they have no program-level official
source or verification history. They are excluded from quality-complete
counts. Wikipedia, ranking pages, and student forums also cannot satisfy a
publication gate.

The Stage 2 projection reduces the destination/degree scope to 259 candidates:
127 Europe, 98 Asia, 8 Africa, and 26 Pacific. Stage 3 converts those
universities to draft and archives all 1,025 legacy programs until each real
opportunity is re-sourced.

## Duplicate and orphan reconciliation

There are no exact duplicates after normalized full-name comparison and no
orphan program relationships. A deliberate normalization review confirmed two
duplicate identity pairs:

| Archived duplicate | Canonical retained UUID | Reason |
| --- | --- | --- |
| `University of Auckland` (`775cedef…`) | `The University of Auckland` (`3f285f10…`) | Same country, coordinates, rank, image, and normalized institution name |
| `The University of Queensland` (`8bd1d6a3…`) | `University of Queensland` (`27b47a7d…`) | Same country, coordinates, rank, image, and normalized institution name |

The migration preserves both rows, archives the later duplicate, and records a
canonical redirect. It does not merge their generated programs because those
program claims are all archived and represent different unsourced titles.

Five high-similarity names were reviewed and intentionally not merged because
they are distinct institutions or require official identity evidence:
Université d'Alger 3 / Université d'Alger; IIT Kharagpur / IIT Kanpur;
University of Science and Technology Beijing / University of Science and
Technology of China; Politecnico di Torino / Politecnico di Milano; and
Universiti Sains Malaysia / Universiti Putra Malaysia.

## Publication quality gates

Every public program must have:

- an exact Bachelor's title and verified parent university in an allowed ISO
  destination;
- a primary ISCED-F subject, BCP 47 teaching language, official program URL,
  official evidence for identity/subject/language, and verification history;
- `discovery_only` status when the remaining admissions or cost data is
  incomplete.

`verified_matchable` additionally requires:

- an official application URL and application evidence;
- a sourced active offering with duration, study mode, and campus where
  applicable;
- a sourced open/upcoming/rolling intake with a fixed deadline or rolling
  window;
- current international tuition, currency, academic year, and confirmation
  that required fees are complete; and
- an active, sourced, qualification-specific requirement set with academic,
  subject, language, test, age, and residency rules explicitly represented.

Database constraint triggers re-check published rows when dependent evidence
or facts change. Verification events are append-only. Research leads and
unverified sources cannot promote a record.

## Remaining coverage gaps

All four regions currently have a verified coverage gap of 100%. Closing that
gap requires a separately reviewed official-source cohort; Stage 3 does not
invent data or infer compatibility from legacy AI fields. Recommended
collection order is:

1. official institution identity and recognition evidence;
2. exact active Bachelor program pages and teaching language;
3. official international application and intake pages;
4. current tuition and mandatory fee schedules; and
5. qualification-specific admissions pages.

Run `npm run catalog:validate` on every proposed import and
`npm run catalog:audit` for a deterministic manifest summary.
