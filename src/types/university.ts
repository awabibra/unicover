export type EcosystemType = 'global_hub' | 'traditional_crucible' | 'emerging_frontier';
export type RigorType = 'ruthless' | 'collaborative' | 'efficient';

// Used by the matching layer (useProfileStore, matchingEngine).
export type Trajectory = 'founder' | 'sovereign' | 'institutional' | 'deep_tech';
export type Ecosystem = EcosystemType;
export type Rigor = RigorType;

export interface University {
  id: string;
  slug: string;
  name: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  image_url: string | null;
  acceptance_rate: number | null;
  annual_tuition_eur: number | null;
  ecosystem: EcosystemType;
  rigor: RigorType;
  trajectory_founder: number | null;
  trajectory_sovereign: number | null;
  trajectory_institutional: number | null;
  trajectory_deep_tech: number | null;
  core_disciplines: string[];
  created_at: string;
}

export interface UniversityPin {
  id: string;
  slug: string;
  name: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  matchScore?: number;
}
