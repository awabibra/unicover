import path from 'node:path';
import { validateCatalogFile } from './validate';

async function main() {
  const inputPath = path.resolve(
    process.argv[2] ?? 'data/catalog/catalog.json',
  );
  const result = await validateCatalogFile(inputPath);

  if (!result.success) {
    for (const issue of result.error.issues) {
      console.error(`${issue.path.join('.') || '<root>'}: ${issue.message}`);
    }
    process.exitCode = 1;
    return;
  }

  const catalog = result.data;
  const activePrograms = catalog.programs.filter((program) =>
    program.catalogStatus === 'verified_matchable'
    || program.catalogStatus === 'discovery_only'
  );
  const countsByRegion = Object.fromEntries(
    ['Europe', 'Asia', 'Africa', 'Pacific'].map((region) => [
      region,
      catalog.universities.filter(
        (university) =>
          university.catalogStatus === 'verified'
          && university.destinationRegion === region,
      ).length,
    ]),
  );

  console.log(JSON.stringify({
    input: inputPath,
    generatedAt: catalog.generatedAt,
    universities: {
      total: catalog.universities.length,
      verified: catalog.universities.filter(
        (university) => university.catalogStatus === 'verified',
      ).length,
      byRegion: countsByRegion,
    },
    programs: {
      total: catalog.programs.length,
      verifiedMatchable: activePrograms.filter(
        (program) => program.catalogStatus === 'verified_matchable',
      ).length,
      discoveryOnly: activePrograms.filter(
        (program) => program.catalogStatus === 'discovery_only',
      ).length,
      archived: catalog.programs.filter(
        (program) => program.catalogStatus === 'archived',
      ).length,
    },
  }, null, 2));
}

void main();
