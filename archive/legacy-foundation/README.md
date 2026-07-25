# Legacy foundation archive

These files are intentionally excluded from the production application,
TypeScript, ESLint, Supabase migrations, seeding, and package commands.

They capture the pre-Stage-1 database history, generated seeds, mock catalog,
and one-off ingestion/research utilities. Several files reference deleted
database columns, contain non-Bachelor or Americas catalog records, or perform
destructive catalog operations.

Do not run or restore them as active sources. They are retained only for
historical comparison and require an explicit review before reuse.

`stage-2-mvp-surfaces/` contains the mock dashboard, local-storage wishlist
pipeline, and hydration helper removed from production during Stage 2. Cached
browser entries may remain on user devices, but no active route or component
imports or renders them.
