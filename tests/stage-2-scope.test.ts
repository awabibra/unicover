import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import {
  DESTINATION_REGIONS,
  isDestinationRegion,
  sanitizeDestinationRegions,
} from '../src/lib/destinations';

const repositoryRoot = path.resolve(import.meta.dirname, '..');

async function read(relativePath: string) {
  return readFile(path.join(repositoryRoot, relativePath), 'utf8');
}

async function activeSourceFiles(directory = 'src'): Promise<string[]> {
  const absoluteDirectory = path.join(repositoryRoot, directory);
  const entries = await readdir(absoluteDirectory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const relativePath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        return activeSourceFiles(relativePath);
      }
      return /\.(?:ts|tsx)$/.test(entry.name) ? [relativePath] : [];
    }),
  );

  return files.flat();
}

test('destination regions are exactly the MVP regions', () => {
  assert.deepEqual(DESTINATION_REGIONS, [
    'Europe',
    'Asia',
    'Africa',
    'Pacific',
  ]);
  assert.equal(isDestinationRegion('Pacific'), true);
  assert.equal(isDestinationRegion('North America'), false);
  assert.deepEqual(
    sanitizeDestinationRegions([
      'Europe',
      'North America',
      'Pacific',
      'Caribbean',
    ]),
    ['Europe', 'Pacific'],
  );
});

test('canonical migration contains the full taxonomy and exact Pacific set', async () => {
  const migration = await read(
    'supabase/migrations/20260724173306_stage_2_scope_taxonomy.sql',
  );
  const taxonomyBlock = migration
    .split('values\n')[1]
    .split('\n;\n\n-- Resolve')[0];
  const rows = Array.from(
    taxonomyBlock.matchAll(
      /\('([A-Z]{2})', '([A-Z]{3})', '([0-9]{3})',[\s\S]*?(?:true|false)\)(?:,|$)/g,
    ),
  );

  assert.equal(rows.length, 249);

  const pacific = Array.from(
    taxonomyBlock.matchAll(
      /\('([A-Z]{2})',[^\n]+, 'Pacific', true\)/g,
    ),
    (match) => match[1],
  ).sort();

  assert.deepEqual(pacific, [
    'AU',
    'FJ',
    'FM',
    'KI',
    'MH',
    'NR',
    'NZ',
    'PG',
    'PW',
    'SB',
    'TO',
    'TV',
    'VU',
    'WS',
  ]);
  assert.match(taxonomyBlock, /\('RU',[^\n]+, 'Europe', true\)/);
  assert.match(taxonomyBlock, /\('TR',[^\n]+, 'Asia', true\)/);
  assert.match(taxonomyBlock, /\('CK',[^\n]+, null, false\)/);
  assert.match(taxonomyBlock, /\('US',[^\n]+, null, false\)/);
});

test('production catalog code uses canonical scope columns', async () => {
  const catalog = await read('src/lib/supabase/catalog-core.ts');

  assert.match(catalog, /\.eq\('is_active', true\)/);
  assert.match(
    catalog,
    /\.eq\('country_taxonomy\.destination_allowed', true\)/,
  );
  assert.match(catalog, /\.eq\('degree_level', "Bachelor's"\)/);
  assert.match(catalog, /country_code:/);
  assert.match(catalog, /destination_region:/);
  assert.doesNotMatch(catalog, /getDestinationRegion/);
});

test('direct university routes cannot bypass server-side scope checks', async () => {
  const route = await read('src/app/discover/university/[id]/page.tsx');

  assert.match(route, /fetchServerCatalogUniversities/);
  assert.match(route, /notFound\(\)/);
  assert.doesNotMatch(route, /getBrowserSupabaseClient/);
});

test('unavailable and mock routes are server redirects', async () => {
  const redirectRoutes = [
    'src/app/dashboard/page.tsx',
    'src/app/(tools)/dashboard/preview/page.tsx',
    'src/app/(tools)/credential-check/page.tsx',
    'src/app/(tools)/motivational-letter/page.tsx',
    'src/app/(tools)/visa-kit/page.tsx',
    'src/app/discover/results/page.tsx',
    'src/app/onboarding/step-8/page.tsx',
  ];

  for (const routePath of redirectRoutes) {
    const source = await read(routePath);
    assert.match(source, /redirect\('\/coming-soon'\)/, routePath);
    assert.doesNotMatch(source, /usePipelineStore/, routePath);
  }
});

test('active source has no destination-Americas controls or mock pipeline', async () => {
  const files = await activeSourceFiles();
  const source = (
    await Promise.all(
      files.map(async (file) => `${file}\n${await read(file)}`),
    )
  ).join('\n');

  assert.doesNotMatch(source, /\bNorth America\b/);
  assert.doesNotMatch(source, /\bUS \/ Canada\b/);
  assert.doesNotMatch(source, /\bUSA\b/);
  assert.doesNotMatch(source, /usePipelineStore/);
  assert.doesNotMatch(source, /matchPercentage/);
  assert.doesNotMatch(source, /matchScore/);
  assert.doesNotMatch(source, /getDestinationRegion/);
});

test('US remains valid applicant geography without a fake generic diploma', async () => {
  const typeSource = await read('src/types/university.ts');
  const onboarding = await read('src/app/onboarding/step-4/page.tsx');
  const migration = await read(
    'supabase/migrations/20260725104858_stage_4_universal_qualifications.sql',
  );

  assert.doesNotMatch(typeSource, /US High School Diploma \(GPA\)/);
  assert.doesNotMatch(onboarding, /US High School Diploma \(GPA\)/);
  assert.match(onboarding, /CountryCombobox/);
  assert.match(onboarding, /diploma_country_code/);
  assert.match(migration, /code in \('US_HIGH_SCHOOL', 'NATIONAL_OTHER'\)/);
  assert.doesNotMatch(onboarding, /Undergraduate University Region/);
});
