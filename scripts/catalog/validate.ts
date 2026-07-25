import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { catalogManifestSchema } from './schema';

export async function validateCatalogFile(filePath: string) {
  const payload: unknown = JSON.parse(await readFile(filePath, 'utf8'));
  return catalogManifestSchema.safeParse(payload);
}

const invokedPath = process.argv[1]
  ? path.resolve(process.argv[1])
  : null;
const modulePath = path.resolve(fileURLToPath(import.meta.url));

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
  } else {
    console.log(
      `Catalog manifest valid: ${result.data.universities.length} universities, ${result.data.programs.length} programs`,
    );
  }
}

if (invokedPath === modulePath) {
  void main();
}
