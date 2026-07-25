# Verified catalog import boundary

`catalog.json` is the only checked-in Stage 3 import manifest. It is empty by
design: the prior live catalog is generated data with no program-level official
sources, so none of it is safe to promote.

Before adding a record:

1. use stable UUIDs and ISO alpha-2 destination country codes;
2. capture official HTTP(S) evidence and verification dates;
3. keep incomplete real programs as `discovery_only`;
4. use `verified_matchable` only when offering, intake/deadline, international
   costs, and qualification-specific requirements are complete; and
5. run `npm run catalog:validate`.

This file is an offline review artifact. It is not an automatic seed and no
package command writes it to a linked Supabase project.
