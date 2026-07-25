import type { DestinationRegion } from '@/types/university';

export const DESTINATION_REGIONS = [
  'Europe',
  'Asia',
  'Africa',
  'Pacific',
] as const satisfies readonly DestinationRegion[];

const destinationRegionSet = new Set<string>(DESTINATION_REGIONS);

export function isDestinationRegion(
  value: string | null | undefined,
): value is DestinationRegion {
  return value !== undefined
    && value !== null
    && destinationRegionSet.has(value);
}

export function sanitizeDestinationRegions(
  values: readonly string[] | null | undefined,
): DestinationRegion[] {
  return (values ?? []).filter(isDestinationRegion);
}
