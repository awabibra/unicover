import type { CountryTaxonomyRow } from '@/types/database';
import { getBrowserSupabaseClient } from './supabase/browser';

export type CountryOption = Pick<
  CountryTaxonomyRow,
  | 'iso_alpha2'
  | 'iso_alpha3'
  | 'name'
  | 'region'
  | 'subregion'
  | 'destination_region'
  | 'destination_allowed'
>;

export async function fetchCountryOptions(): Promise<CountryOption[]> {
  const { data, error } = await getBrowserSupabaseClient()
    .from('country_taxonomy')
    .select(
      'iso_alpha2, iso_alpha3, name, region, subregion, destination_region, destination_allowed',
    )
    .order('name');

  if (error) {
    throw error;
  }

  return data;
}
