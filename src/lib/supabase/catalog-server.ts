import 'server-only';

import type { CatalogQuery } from './catalog-core';
import { fetchScopedCatalog } from './catalog-core';
import { createPublicServerSupabaseClient } from './public-server';

export async function fetchServerCatalogUniversities(
  options: CatalogQuery = {},
) {
  return fetchScopedCatalog(createPublicServerSupabaseClient(), options);
}
