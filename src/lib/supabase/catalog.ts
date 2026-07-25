import type { CatalogQuery } from './catalog-core';
import { fetchScopedCatalog } from './catalog-core';
import { getBrowserSupabaseClient } from './browser';

export async function fetchCatalogUniversities(
  options: CatalogQuery = {},
) {
  return fetchScopedCatalog(getBrowserSupabaseClient(), options);
}
