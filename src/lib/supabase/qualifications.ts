import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AssessmentComponentRow,
  AssessmentDefinitionRow,
  AssessmentScaleRow,
  AwardingBodyRow,
  Database,
  QualificationGradeBandRow,
  QualificationGradingScaleRow,
  QualificationSystemRow,
  SecondarySubjectRow,
} from '@/types/database';
import type { QualificationRegistryOption } from '@/types/qualifications';

export type AssessmentRegistryOption = AssessmentDefinitionRow & {
  scales: AssessmentScaleRow[];
  components: AssessmentComponentRow[];
};

export async function fetchQualificationRegistry(
  supabase: SupabaseClient<Database>,
): Promise<QualificationRegistryOption[]> {
  const [
    { data: systems, error: systemsError },
    { data: bodies, error: bodiesError },
    { data: scales, error: scalesError },
    { data: bands, error: bandsError },
    { data: subjectLevels, error: subjectLevelsError },
  ] = await Promise.all([
    supabase
      .from('qualification_systems')
      .select('*')
      .eq('is_active', true)
      .eq('verification_status', 'verified')
      .order('name'),
    supabase
      .from('awarding_bodies')
      .select('*')
      .eq('verification_status', 'verified'),
    supabase
      .from('qualification_grading_scales')
      .select('*')
      .eq('verification_status', 'verified'),
    supabase
      .from('qualification_grade_bands')
      .select('*')
      .order('sort_rank'),
    supabase
      .from('qualification_subject_levels')
      .select('*')
      .order('sort_rank'),
  ]);

  if (systemsError) throw systemsError;
  if (bodiesError) throw bodiesError;
  if (scalesError) throw scalesError;
  if (bandsError) throw bandsError;
  if (subjectLevelsError) throw subjectLevelsError;

  const bodiesById = new Map<string, AwardingBodyRow>(
    bodies.map((body) => [body.id, body]),
  );
  const bandsByScale = new Map<string, QualificationGradeBandRow[]>();
  for (const band of bands) {
    bandsByScale.set(band.grading_scale_id, [
      ...(bandsByScale.get(band.grading_scale_id) ?? []),
      band,
    ]);
  }
  const scalesBySystem = new Map<string, QualificationGradingScaleRow[]>();
  for (const scale of scales) {
    scalesBySystem.set(scale.qualification_system_id, [
      ...(scalesBySystem.get(scale.qualification_system_id) ?? []),
      scale,
    ]);
  }

  return systems.flatMap((system: QualificationSystemRow) => {
    const body = system.awarding_body_id
      ? bodiesById.get(system.awarding_body_id)
      : undefined;
    if (!body) return [];

    return [{
      id: system.id,
      code: system.code,
      name: system.name,
      diploma_country_code: system.diploma_country_code,
      is_global: system.is_global,
      awarding_body: {
        id: body.id,
        name: body.canonical_name,
      },
      subject_levels: subjectLevels
        .filter((level) => level.qualification_system_id === system.id)
        .map((level) => ({
          id: level.id,
          code: level.code,
          name: level.name,
          sort_rank: level.sort_rank,
        })),
      scales: (scalesBySystem.get(system.id) ?? []).map((scale) => ({
        id: scale.id,
        code: scale.code,
        name: scale.name,
        applies_to:
          scale.applies_to as QualificationRegistryOption['scales'][number]['applies_to'],
        value_type:
          scale.value_type as QualificationRegistryOption['scales'][number]['value_type'],
        direction:
          scale.direction as QualificationRegistryOption['scales'][number]['direction'],
        numeric_min: scale.numeric_min,
        numeric_max: scale.numeric_max,
        bands: (bandsByScale.get(scale.id) ?? []).map((band) => ({
          id: band.id,
          code: band.code,
          label: band.label,
          sort_rank: band.sort_rank,
        })),
      })),
    }];
  });
}

export async function fetchAssessmentRegistry(
  supabase: SupabaseClient<Database>,
  category?: 'language' | 'standardized',
): Promise<AssessmentRegistryOption[]> {
  let definitionsQuery = supabase
    .from('assessment_definitions')
    .select('*')
    .eq('verification_status', 'verified')
    .order('canonical_name');
  if (category) {
    definitionsQuery = definitionsQuery.eq('category', category);
  }

  const { data: definitions, error: definitionsError } =
    await definitionsQuery;
  if (definitionsError) throw definitionsError;
  if (definitions.length === 0) return [];

  const definitionIds = definitions.map((definition) => definition.id);
  const [
    { data: scales, error: scalesError },
    { data: components, error: componentsError },
  ] = await Promise.all([
    supabase
      .from('assessment_scales')
      .select('*')
      .in('assessment_definition_id', definitionIds),
    supabase
      .from('assessment_components')
      .select('*')
      .in('assessment_definition_id', definitionIds),
  ]);

  if (scalesError) throw scalesError;
  if (componentsError) throw componentsError;

  return definitions.map((definition) => ({
    ...definition,
    scales: scales.filter(
      (scale) => scale.assessment_definition_id === definition.id,
    ),
    components: components.filter(
      (component) =>
        component.assessment_definition_id === definition.id,
    ),
  }));
}

export async function fetchSecondarySubjects(
  supabase: SupabaseClient<Database>,
): Promise<SecondarySubjectRow[]> {
  const { data, error } = await supabase
    .from('secondary_subjects')
    .select('*')
    .eq('is_active', true)
    .order('canonical_name');

  if (error) throw error;
  return data;
}
