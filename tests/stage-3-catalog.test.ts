import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { catalogManifestSchema } from '../scripts/catalog/schema';
import { validateCatalogFile } from '../scripts/catalog/validate';

const repositoryRoot = path.resolve(import.meta.dirname, '..');

async function read(relativePath: string) {
  return readFile(path.join(repositoryRoot, relativePath), 'utf8');
}

test('the checked-in catalog manifest is valid and intentionally empty', async () => {
  const result = await validateCatalogFile(
    path.join(repositoryRoot, 'data/catalog/catalog.json'),
  );

  assert.equal(result.success, true);
  if (!result.success) return;
  assert.equal(result.data.universities.length, 0);
  assert.equal(result.data.programs.length, 0);
});

test('incomplete public and matchable records fail before import', () => {
  const result = catalogManifestSchema.safeParse({
    schemaVersion: 1,
    generatedAt: '2026-07-25T00:00:00.000Z',
    universities: [{
      id: '10000000-0000-4000-8000-000000000001',
      canonicalName: 'Fixture University',
      aliases: [],
      countryCode: 'GB',
      destinationRegion: 'Europe',
      city: 'London',
      coordinates: { latitude: 51.5, longitude: -0.1 },
      institutionType: 'public',
      officialWebsiteUrl: 'https://fixture.example',
      recognitionStatus: 'recognized',
      catalogStatus: 'verified',
      lastVerifiedAt: '2026-07-25T00:00:00.000Z',
      sources: [],
    }],
    programs: [{
      id: '10000000-0000-4000-8000-000000000002',
      universityId: '10000000-0000-4000-8000-000000000001',
      exactTitle: 'Bachelor of Fixture Studies',
      degreeLevel: "Bachelor's",
      subjectCodes: [],
      teachingLanguages: [],
      officialProgramUrl: 'https://fixture.example/program',
      officialApplicationUrl: null,
      catalogStatus: 'verified_matchable',
      lastVerifiedAt: '2026-07-25T00:00:00.000Z',
      offerings: [],
      costPeriods: [],
      requirementSets: [],
      sources: [],
    }],
  });

  assert.equal(result.success, false);
  if (result.success) return;
  const messages = result.error.issues.map((issue) => issue.message).join('\n');
  assert.match(messages, /official identity evidence/);
  assert.match(messages, /subject, and teaching language/);
  assert.match(messages, /Matchable programs require/);
  assert.match(messages, /cost evidence/);
  assert.match(messages, /admissions evidence/);
});

test('the database migration archives legacy claims and prevents promotion gaps', async () => {
  const migration = await read(
    'supabase/migrations/20260724222641_stage_3_trustworthy_catalog.sql',
  );

  assert.match(migration, /unverified_generated_catalog/);
  assert.match(migration, /catalog_status = 'archived'/);
  assert.match(migration, /source_origin = 'legacy_generated'/);
  assert.doesNotMatch(
    migration,
    /\bdelete\s+from\s+public\.(?:universities|programs)\b/i,
  );
  assert.doesNotMatch(
    migration,
    /\btruncate\s+(?:table\s+)?public\.(?:universities|programs)\b/i,
  );
  assert.match(migration, /requires one canonical primary subject/);
  assert.match(migration, /requires official subject-classification evidence/);
  assert.match(migration, /requires verification history/);
  assert.match(migration, /requires sourced international tuition/);
  assert.match(migration, /complete sourced qualification-specific requirement set/);
  assert.match(migration, /catalog_sources_verified_check/);
  assert.match(migration, /Catalog verification events are append-only/);
});

test('catalog Data API policies expose curated rows but not provenance operations', async () => {
  const migration = await read(
    'supabase/migrations/20260724222641_stage_3_trustworthy_catalog.sql',
  );
  const revokeBlock = migration.match(
    /revoke all on table[\s\S]+?from public, anon, authenticated;/,
  )?.[0];

  assert.ok(revokeBlock);
  for (const privateTable of [
    'catalog_sources',
    'catalog_evidence',
    'catalog_verification_events',
    'university_profiles',
    'university_sources',
    'program_intelligence',
  ]) {
    assert.match(revokeBlock, new RegExp(`public\\.${privateTable}`), privateTable);
  }
  assert.match(migration, /create policy catalog_read_programs/);
  assert.match(migration, /private\.is_public_bachelor_program\(id\)/);
  assert.match(migration, /create policy university_redirects_read/);
});

test('production catalog reads only canonical source-backed tables', async () => {
  const catalog = await read('src/lib/supabase/catalog-core.ts');

  assert.match(catalog, /\.eq\('catalog_status', 'verified'\)/);
  assert.match(
    catalog,
    /\.in\('catalog_status', \[\.\.\.PUBLIC_PROGRAM_STATUSES\]\)/,
  );
  assert.match(catalog, /\.eq\('degree_level', "Bachelor's"\)/);
  assert.match(catalog, /\.from\('university_redirects'\)/);
  assert.match(catalog, /\.from\('program_teaching_languages'\)/);
  assert.match(catalog, /\.from\('program_subjects'\)/);
  assert.match(catalog, /\.from\('program_cost_periods'\)/);
  assert.match(catalog, /\.from\('program_requirement_sets'\)/);
  assert.match(catalog, /\.from\('program_academic_requirements'\)/);
  assert.match(
    catalog,
    /\.from\('program_assessment_requirement_groups'\)/,
  );
  assert.match(catalog, /\.from\('program_assessment_requirements'\)/);
  assert.doesNotMatch(catalog, /program_language_requirements/);
  assert.doesNotMatch(catalog, /university_profiles/);
  assert.doesNotMatch(catalog, /program_intelligence/);
  assert.doesNotMatch(catalog, /overview_description/);
  assert.doesNotMatch(catalog, /acceptance_rate/);
});

test('direct detail IDs are scoped and canonical duplicate IDs redirect', async () => {
  const route = await read('src/app/discover/university/[id]/page.tsx');

  assert.match(route, /fetchServerCatalogUniversities\(\{ ids: \[id\] \}\)/);
  assert.match(route, /notFound\(\)/);
  assert.match(route, /university\.id !== id/);
  assert.match(route, /redirect\(`\/discover\/university\/\$\{university\.id\}`\)/);
});

test('generated database types include every normalized Stage 3 relation', async () => {
  const types = await read('src/types/database.generated.ts');

  for (const table of [
    'subject_taxonomy',
    'qualification_systems',
    'university_aliases',
    'program_subjects',
    'program_teaching_languages',
    'program_offerings',
    'program_intakes',
    'program_cost_periods',
    'program_cost_items',
    'program_requirement_sets',
    'program_requirement_residencies',
    'program_academic_requirements',
    'program_grade_profile_requirements',
    'program_subject_requirement_groups',
    'program_subject_requirements',
    'program_assessment_requirement_groups',
    'program_assessment_requirements',
    'program_assessment_component_requirements',
    'catalog_sources',
    'catalog_evidence',
    'catalog_verification_events',
    'university_redirects',
    'program_redirects',
  ]) {
    assert.match(types, new RegExp(`\\b${table}: DatabaseTable<`), table);
  }
});

test('catalog tooling is validation-only and has no linked write command', async () => {
  const packageJson = await read('package.json');
  const validator = await read('scripts/catalog/validate.ts');
  const audit = await read('scripts/catalog/audit.ts');
  const tooling = `${packageJson}\n${validator}\n${audit}`;

  assert.match(packageJson, /"catalog:validate"/);
  assert.match(packageJson, /"catalog:audit"/);
  assert.doesNotMatch(tooling, /supabase db push/);
  assert.doesNotMatch(tooling, /service_role/i);
  assert.doesNotMatch(tooling, /\.from\(/);
});
