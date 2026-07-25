import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AssessmentDefinitionRow,
  CountryTaxonomyRow,
  Database,
  ProgramAcademicRequirementRow,
  ProgramAssessmentRequirementGroupRow,
  ProgramAssessmentRequirementRow,
  ProgramCostItemRow,
  ProgramCostPeriodRow,
  ProgramGradeProfileRequirementRow,
  ProgramIntakeRow,
  ProgramOfferingRow,
  ProgramRequirementResidencyRow,
  ProgramRequirementSetRow,
  ProgramRow,
  ProgramSubjectRequirementGroupRow,
  ProgramSubjectRequirementRow,
  ProgramSubjectRow,
  ProgramTeachingLanguageRow,
  QualificationGradeBandRow,
  QualificationGradingScaleRow,
  QualificationSubjectLevelRow,
  QualificationSystemRow,
  SecondarySubjectRow,
  SubjectTaxonomyRow,
  UniversityRow,
} from '@/types/database';
import type {
  CatalogCost,
  CatalogIntake,
  CatalogProgram,
  CatalogRequirementSet,
  DestinationRegion,
  FullUniversityPin,
} from '@/types/university';
import { isDestinationRegion } from '@/lib/destinations';

const CATALOG_PAGE_SIZE = 1000;
const PUBLIC_PROGRAM_STATUSES = [
  'verified_matchable',
  'discovery_only',
] as const;

type CatalogCountry = Pick<
  CountryTaxonomyRow,
  'iso_alpha2' | 'name' | 'destination_region' | 'destination_allowed'
>;

type UniversityWithCountry = UniversityRow & {
  country_taxonomy: CatalogCountry;
};

type ProgramSubjectWithTaxonomy = ProgramSubjectRow & {
  subject_taxonomy: Pick<SubjectTaxonomyRow, 'code' | 'name'>;
};

export type CatalogQuery = {
  ids?: string[];
  slug?: string;
  destinationRegion?: DestinationRegion;
  search?: string;
};

function groupBy<T>(
  rows: T[],
  key: (row: T) => string,
): Map<string, T[]> {
  const grouped = new Map<string, T[]>();
  for (const row of rows) {
    const groupKey = key(row);
    grouped.set(groupKey, [...(grouped.get(groupKey) ?? []), row]);
  }
  return grouped;
}

function normalizeSearchValue(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

function asCatalogIntake(intake: ProgramIntakeRow): CatalogIntake {
  return {
    id: intake.id,
    name: intake.intake_name,
    academic_year_start: intake.academic_year_start,
    starts_on: intake.starts_on,
    application_opens_on: intake.application_opens_on,
    application_deadline: intake.application_deadline,
    deadline_type: intake.deadline_type as CatalogIntake['deadline_type'],
    application_status:
      intake.application_status as CatalogIntake['application_status'],
  };
}

function asCatalogCost(
  period: ProgramCostPeriodRow | undefined,
  items: ProgramCostItemRow[],
): CatalogCost | null {
  if (!period) {
    return null;
  }

  const tuition = items.find(
    (item) =>
      item.cost_period_id === period.id && item.fee_type === 'tuition',
  );
  if (!tuition) {
    return null;
  }

  return {
    academic_year_start: period.academic_year_start,
    currency_code: period.currency_code,
    tuition_amount: tuition.amount,
    tuition_cadence: tuition.cadence as CatalogCost['tuition_cadence'],
    required_fees_complete: period.required_fees_complete,
    required_fees: items
      .filter(
        (item) =>
          item.cost_period_id === period.id
          && item.fee_type !== 'tuition'
          && item.is_required,
      )
      .map((item) => ({
        fee_type: item.fee_type,
        label: item.label,
        amount: item.amount,
        cadence: item.cadence,
      })),
  };
}

function asCatalogRequirementSet(
  requirementSet: ProgramRequirementSetRow,
  qualificationSystems: QualificationSystemRow[],
  residencies: ProgramRequirementResidencyRow[],
  academicRequirements: ProgramAcademicRequirementRow[],
  gradeProfileRequirements: ProgramGradeProfileRequirementRow[],
  gradingScales: QualificationGradingScaleRow[],
  gradeBands: QualificationGradeBandRow[],
  subjectGroups: ProgramSubjectRequirementGroupRow[],
  subjectRequirements: ProgramSubjectRequirementRow[],
  secondarySubjects: SecondarySubjectRow[],
  subjectLevels: QualificationSubjectLevelRow[],
  assessmentGroups: ProgramAssessmentRequirementGroupRow[],
  assessmentRequirements: ProgramAssessmentRequirementRow[],
  assessmentDefinitions: AssessmentDefinitionRow[],
): CatalogRequirementSet | null {
  const qualificationSystem = qualificationSystems.find(
    (system) => system.id === requirementSet.qualification_system_id,
  );
  if (!qualificationSystem) {
    return null;
  }

  return {
    id: requirementSet.id,
    route_code: requirementSet.route_code,
    route_label: requirementSet.route_label,
    qualification_system: {
      code: qualificationSystem.code,
      name: qualificationSystem.name,
    },
    diploma_country_code: requirementSet.diploma_country_code,
    academic_year_start: requirementSet.academic_year_start,
    last_verified_at: requirementSet.last_verified_at,
    residency_scope:
      requirementSet.residency_scope as CatalogRequirementSet['residency_scope'],
    residency_rules: residencies
      .filter((rule) => rule.requirement_set_id === requirementSet.id)
      .map((rule) => ({
        country_code: rule.country_code,
        eligibility:
          rule.eligibility as 'eligible' | 'ineligible',
      })),
    minimum_age: requirementSet.minimum_age,
    maximum_age: requirementSet.maximum_age,
    academic_requirements: academicRequirements
      .filter((rule) => rule.requirement_set_id === requirementSet.id)
      .map((rule) => {
        const scale = rule.grading_scale_id
          ? gradingScales.find(
            (candidate) => candidate.id === rule.grading_scale_id,
          )
          : undefined;
        const band = rule.threshold_grade_band_id
          ? gradeBands.find(
            (candidate) => candidate.id === rule.threshold_grade_band_id,
          )
          : undefined;
        return {
          id: rule.id,
          requirement_kind:
            rule.requirement_kind as CatalogRequirementSet[
              'academic_requirements'
            ][number]['requirement_kind'],
          scale_name: scale?.name ?? null,
          threshold_numeric: rule.threshold_numeric,
          threshold_grade: band?.code ?? null,
          required_subject_count: rule.required_subject_count,
          grade_profile: gradeProfileRequirements
            .filter(
              (profile) => profile.academic_requirement_id === rule.id,
            )
            .sort((left, right) => left.position - right.position)
            .map((profile) =>
              gradeBands.find(
                (candidate) =>
                  candidate.id === profile.minimum_grade_band_id,
              )?.code ?? '?',
            ),
          requirement_text: rule.requirement_text,
          comparator: rule.comparator,
        };
      }),
    subject_requirements: subjectRequirements
      .filter((rule) =>
        subjectGroups.some(
          (group) =>
            group.id === rule.group_id
            && group.requirement_set_id === requirementSet.id,
        ),
      )
      .map((rule) => {
        const subject = secondarySubjects.find(
          (candidate) => candidate.id === rule.secondary_subject_id,
        );
        const level = rule.subject_level_id
          ? subjectLevels.find(
            (candidate) => candidate.id === rule.subject_level_id,
          )
          : undefined;
        const band = rule.threshold_grade_band_id
          ? gradeBands.find(
            (candidate) => candidate.id === rule.threshold_grade_band_id,
          )
          : undefined;
        return {
          id: rule.id,
          subject_name: subject?.canonical_name ?? 'Verified subject',
          subject_level: level?.name ?? null,
          comparator: rule.comparator,
          threshold_numeric: rule.threshold_numeric,
          threshold_grade: band?.code ?? null,
        };
      }),
    assessment_requirements: assessmentRequirements
      .filter((rule) =>
        assessmentGroups.some(
          (group) =>
            group.id === rule.group_id
            && group.requirement_set_id === requirementSet.id,
        ),
      )
      .map((rule) => {
        const group = assessmentGroups.find(
          (candidate) => candidate.id === rule.group_id,
        );
        const definition = assessmentDefinitions.find(
          (candidate) => candidate.id === rule.assessment_definition_id,
        );
        return {
          id: rule.id,
          category:
            (group?.category ?? 'standardized') as
              | 'language'
              | 'standardized',
          assessment_name:
            definition?.canonical_name ?? 'Verified assessment',
          comparator: rule.comparator,
          threshold_numeric: rule.threshold_numeric,
        };
      }),
  };
}

function asCatalogProgram(
  program: ProgramRow,
  languages: ProgramTeachingLanguageRow[],
  subjects: ProgramSubjectWithTaxonomy[],
  offerings: ProgramOfferingRow[],
  intakes: ProgramIntakeRow[],
  costPeriods: ProgramCostPeriodRow[],
  costItems: ProgramCostItemRow[],
  requirementSets: ProgramRequirementSetRow[],
  qualificationSystems: QualificationSystemRow[],
  residencies: ProgramRequirementResidencyRow[],
  academicRequirements: ProgramAcademicRequirementRow[],
  gradeProfileRequirements: ProgramGradeProfileRequirementRow[],
  gradingScales: QualificationGradingScaleRow[],
  gradeBands: QualificationGradeBandRow[],
  subjectGroups: ProgramSubjectRequirementGroupRow[],
  subjectRequirements: ProgramSubjectRequirementRow[],
  secondarySubjects: SecondarySubjectRow[],
  subjectLevels: QualificationSubjectLevelRow[],
  assessmentGroups: ProgramAssessmentRequirementGroupRow[],
  assessmentRequirements: ProgramAssessmentRequirementRow[],
  assessmentDefinitions: AssessmentDefinitionRow[],
): CatalogProgram | null {
  if (
    program.degree_level !== "Bachelor's"
    || !PUBLIC_PROGRAM_STATUSES.includes(
      program.catalog_status as (typeof PUBLIC_PROGRAM_STATUSES)[number],
    )
    || !program.official_program_url
    || !program.last_verified_at
  ) {
    return null;
  }

  const primaryOffering =
    offerings.find(
      (offering) => offering.program_id === program.id && offering.is_active,
    ) ?? null;
  const offeringIntakes = primaryOffering
    ? intakes
      .filter(
        (intake) =>
          intake.offering_id === primaryOffering.id && intake.is_active,
      )
      .map(asCatalogIntake)
    : [];
  const currentCost = costPeriods.find(
    (period) =>
      period.program_id === program.id
      && period.audience === 'international'
      && period.is_current,
  );

  return {
    id: program.id,
    title: program.title,
    degree_level: "Bachelor's",
    catalog_status:
      program.catalog_status as CatalogProgram['catalog_status'],
    official_program_url: program.official_program_url,
    official_application_url: program.official_application_url,
    last_verified_at: program.last_verified_at,
    teaching_languages: languages
      .filter((language) => language.program_id === program.id)
      .sort((left, right) => Number(right.is_primary) - Number(left.is_primary))
      .map((language) => language.language_tag),
    duration_months: primaryOffering?.duration_months ?? null,
    study_mode:
      (primaryOffering?.study_mode as CatalogProgram['study_mode'])
      ?? null,
    campus: primaryOffering?.campus ?? null,
    subjects: subjects
      .filter((subject) => subject.program_id === program.id)
      .map((subject) => ({
        code: subject.subject_taxonomy.code,
        name: subject.subject_taxonomy.name,
        is_primary: subject.is_primary,
      })),
    active_intakes: offeringIntakes,
    international_cost: asCatalogCost(currentCost, costItems),
    requirement_sets: requirementSets
      .filter((set) => set.program_id === program.id && set.is_active)
      .map((set) =>
        asCatalogRequirementSet(
          set,
          qualificationSystems,
          residencies,
          academicRequirements,
          gradeProfileRequirements,
          gradingScales,
          gradeBands,
          subjectGroups,
          subjectRequirements,
          secondarySubjects,
          subjectLevels,
          assessmentGroups,
          assessmentRequirements,
          assessmentDefinitions,
        ),
      )
      .filter((set): set is CatalogRequirementSet => set !== null),
  };
}

async function resolveUniversityIds(
  supabase: SupabaseClient<Database>,
  ids: string[] | undefined,
): Promise<string[] | undefined> {
  if (!ids) {
    return undefined;
  }
  if (ids.length === 0) {
    return [];
  }

  const { data: redirects, error } = await supabase
    .from('university_redirects')
    .select('old_university_id, canonical_university_id')
    .in('old_university_id', ids);

  if (error) {
    throw error;
  }

  const redirectedIds = new Map(
    redirects.map((redirect) => [
      redirect.old_university_id,
      redirect.canonical_university_id,
    ]),
  );

  return Array.from(
    new Set(ids.map((id) => redirectedIds.get(id) ?? id)),
  );
}

export async function fetchScopedCatalog(
  supabase: SupabaseClient<Database>,
  options: CatalogQuery = {},
): Promise<FullUniversityPin[]> {
  const resolvedIds = await resolveUniversityIds(supabase, options.ids);
  if (resolvedIds?.length === 0) {
    return [];
  }

  const universities: UniversityWithCountry[] = [];
  let page = 0;

  while (true) {
    let query = supabase
      .from('universities')
      .select(`
        *,
        country_taxonomy!universities_country_code_fkey!inner (
          iso_alpha2,
          name,
          destination_region,
          destination_allowed
        )
      `)
      .eq('catalog_status', 'verified')
      .eq('is_active', true)
      .eq('country_taxonomy.destination_allowed', true)
      .order('canonical_name', { ascending: true })
      .range(
        page * CATALOG_PAGE_SIZE,
        (page + 1) * CATALOG_PAGE_SIZE - 1,
      );

    if (resolvedIds) {
      query = query.in('id', resolvedIds);
    }
    if (options.slug) {
      query = query.eq('slug', options.slug);
    }
    if (options.destinationRegion) {
      query = query.eq(
        'country_taxonomy.destination_region',
        options.destinationRegion,
      );
    }

    const { data, error } = await query;
    if (error) {
      throw error;
    }

    universities.push(...data);
    if (data.length < CATALOG_PAGE_SIZE) {
      break;
    }
    page += 1;
  }

  if (universities.length === 0) {
    return [];
  }

  const universityIds = universities.map((university) => university.id);
  const [
    { data: aliases, error: aliasesError },
    { data: programs, error: programsError },
  ] = await Promise.all([
    supabase
      .from('university_aliases')
      .select('university_id, alias')
      .in('university_id', universityIds),
    supabase
      .from('programs')
      .select('*')
      .in('university_id', universityIds)
      .in('catalog_status', [...PUBLIC_PROGRAM_STATUSES])
      .eq('degree_level', "Bachelor's"),
  ]);

  if (aliasesError) {
    throw aliasesError;
  }
  if (programsError) {
    throw programsError;
  }

  const programIds = programs.map((program) => program.id);
  if (programIds.length === 0) {
    return [];
  }

  const [
    { data: languages, error: languagesError },
    { data: subjects, error: subjectsError },
    { data: subjectTaxonomy, error: subjectTaxonomyError },
    { data: offerings, error: offeringsError },
    { data: costPeriods, error: costPeriodsError },
    { data: requirementSets, error: requirementSetsError },
    {
      data: qualificationSystems,
      error: qualificationSystemsError,
    },
  ] = await Promise.all([
    supabase
      .from('program_teaching_languages')
      .select('*')
      .in('program_id', programIds),
    supabase
      .from('program_subjects')
      .select('*')
      .in('program_id', programIds),
    supabase
      .from('subject_taxonomy')
      .select('code, name'),
    supabase
      .from('program_offerings')
      .select('*')
      .in('program_id', programIds)
      .eq('is_active', true),
    supabase
      .from('program_cost_periods')
      .select('*')
      .in('program_id', programIds)
      .eq('audience', 'international')
      .eq('is_current', true),
    supabase
      .from('program_requirement_sets')
      .select('*')
      .in('program_id', programIds)
      .eq('is_active', true),
    supabase
      .from('qualification_systems')
      .select('*')
      .eq('is_active', true),
  ]);

  if (languagesError) throw languagesError;
  if (subjectsError) throw subjectsError;
  if (subjectTaxonomyError) throw subjectTaxonomyError;
  if (offeringsError) throw offeringsError;
  if (costPeriodsError) throw costPeriodsError;
  if (requirementSetsError) throw requirementSetsError;
  if (qualificationSystemsError) throw qualificationSystemsError;

  const offeringIds = offerings.map((offering) => offering.id);
  const costPeriodIds = costPeriods.map((period) => period.id);
  const requirementSetIds = requirementSets.map((set) => set.id);
  const [
    { data: intakes, error: intakesError },
    { data: costItems, error: costItemsError },
    { data: residencies, error: residenciesError },
    { data: academicRequirements, error: academicRequirementsError },
    { data: subjectGroups, error: subjectGroupsError },
    { data: assessmentGroups, error: assessmentGroupsError },
    { data: gradingScales, error: gradingScalesError },
    { data: gradeBands, error: gradeBandsError },
    { data: secondarySubjects, error: secondarySubjectsError },
    { data: subjectLevels, error: subjectLevelsError },
    { data: assessmentDefinitions, error: assessmentDefinitionsError },
  ] = await Promise.all([
    offeringIds.length === 0
      ? Promise.resolve({ data: [], error: null })
      : supabase
        .from('program_intakes')
        .select('*')
        .in('offering_id', offeringIds)
        .eq('is_active', true),
    costPeriodIds.length === 0
      ? Promise.resolve({ data: [], error: null })
      : supabase
        .from('program_cost_items')
        .select('*')
        .in('cost_period_id', costPeriodIds),
    requirementSetIds.length === 0
      ? Promise.resolve({ data: [], error: null })
      : supabase
        .from('program_requirement_residencies')
        .select('*')
        .in('requirement_set_id', requirementSetIds),
    requirementSetIds.length === 0
      ? Promise.resolve({ data: [], error: null })
      : supabase
        .from('program_academic_requirements')
        .select('*')
        .in('requirement_set_id', requirementSetIds),
    requirementSetIds.length === 0
      ? Promise.resolve({ data: [], error: null })
      : supabase
        .from('program_subject_requirement_groups')
        .select('*')
        .in('requirement_set_id', requirementSetIds),
    requirementSetIds.length === 0
      ? Promise.resolve({ data: [], error: null })
      : supabase
        .from('program_assessment_requirement_groups')
        .select('*')
        .in('requirement_set_id', requirementSetIds),
    supabase
      .from('qualification_grading_scales')
      .select('*')
      .eq('verification_status', 'verified'),
    supabase
      .from('qualification_grade_bands')
      .select('*')
      .order('sort_rank'),
    supabase
      .from('secondary_subjects')
      .select('*')
      .eq('is_active', true),
    supabase
      .from('qualification_subject_levels')
      .select('*'),
    supabase
      .from('assessment_definitions')
      .select('*')
      .eq('verification_status', 'verified'),
  ]);

  if (intakesError) throw intakesError;
  if (costItemsError) throw costItemsError;
  if (residenciesError) throw residenciesError;
  if (academicRequirementsError) throw academicRequirementsError;
  if (subjectGroupsError) throw subjectGroupsError;
  if (assessmentGroupsError) throw assessmentGroupsError;
  if (gradingScalesError) throw gradingScalesError;
  if (gradeBandsError) throw gradeBandsError;
  if (secondarySubjectsError) throw secondarySubjectsError;
  if (subjectLevelsError) throw subjectLevelsError;
  if (assessmentDefinitionsError) throw assessmentDefinitionsError;

  const academicRequirementIds = academicRequirements.map((rule) => rule.id);
  const subjectGroupIds = subjectGroups.map((group) => group.id);
  const assessmentGroupIds = assessmentGroups.map((group) => group.id);
  const [
    { data: gradeProfileRequirements, error: gradeProfileError },
    { data: subjectRequirements, error: subjectRequirementsError },
    { data: assessmentRequirements, error: assessmentRequirementsError },
  ] = await Promise.all([
    academicRequirementIds.length === 0
      ? Promise.resolve({ data: [], error: null })
      : supabase
        .from('program_grade_profile_requirements')
        .select('*')
        .in('academic_requirement_id', academicRequirementIds),
    subjectGroupIds.length === 0
      ? Promise.resolve({ data: [], error: null })
      : supabase
        .from('program_subject_requirements')
        .select('*')
        .in('group_id', subjectGroupIds),
    assessmentGroupIds.length === 0
      ? Promise.resolve({ data: [], error: null })
      : supabase
        .from('program_assessment_requirements')
        .select('*')
        .in('group_id', assessmentGroupIds),
  ]);
  if (gradeProfileError) throw gradeProfileError;
  if (subjectRequirementsError) throw subjectRequirementsError;
  if (assessmentRequirementsError) throw assessmentRequirementsError;

  const aliasesByUniversity = groupBy(
    aliases,
    (alias) => alias.university_id,
  );
  const programsByUniversity = groupBy(
    programs,
    (program) => program.university_id,
  );
  const subjectByCode = new Map(
    subjectTaxonomy.map((subject) => [subject.code, subject]),
  );
  const subjectsWithTaxonomy: ProgramSubjectWithTaxonomy[] =
    subjects.flatMap((subject) => {
      const taxonomy = subjectByCode.get(subject.subject_code);
      return taxonomy
        ? [{ ...subject, subject_taxonomy: taxonomy }]
        : [];
    });
  const searchValue = options.search
    ? normalizeSearchValue(options.search)
    : null;

  return universities.flatMap((university): FullUniversityPin[] => {
    if (
      !university.canonical_name
      || !university.institution_type
      || !university.official_website_url
      || !university.last_verified_at
      || !isDestinationRegion(
        university.country_taxonomy.destination_region,
      )
    ) {
      return [];
    }

    if (searchValue) {
      const searchableNames = [
        university.canonical_name,
        ...(aliasesByUniversity.get(university.id) ?? []).map(
          (alias) => alias.alias,
        ),
      ].map(normalizeSearchValue);
      if (!searchableNames.some((name) => name.includes(searchValue))) {
        return [];
      }
    }

    const catalogPrograms = (programsByUniversity.get(university.id) ?? [])
      .map((program) =>
        asCatalogProgram(
          program,
          languages,
          subjectsWithTaxonomy,
          offerings,
          intakes,
          costPeriods,
          costItems,
          requirementSets,
          qualificationSystems,
          residencies,
          academicRequirements,
          gradeProfileRequirements,
          gradingScales,
          gradeBands,
          subjectGroups,
          subjectRequirements,
          secondarySubjects,
          subjectLevels,
          assessmentGroups,
          assessmentRequirements,
          assessmentDefinitions,
        ),
      )
      .filter((program): program is CatalogProgram => program !== null);

    if (catalogPrograms.length === 0) {
      return [];
    }

    return [{
      id: university.id,
      slug: university.slug,
      name: university.canonical_name,
      canonical_name: university.canonical_name,
      catalog_status: 'verified',
      city: university.city,
      country: university.country_taxonomy.name,
      country_code: university.country_taxonomy.iso_alpha2,
      destination_region:
        university.country_taxonomy.destination_region,
      lat: university.lat,
      lng: university.lng,
      institution_type: university.institution_type,
      official_website_url: university.official_website_url,
      recognition_status: university.recognition_status,
      last_verified_at: university.last_verified_at,
      image_url: null,
      core_disciplines: Array.from(
        new Set(
          catalogPrograms.flatMap((program) =>
            program.subjects.map((subject) => subject.name),
          ),
        ),
      ),
      programs: catalogPrograms,
    }];
  });
}
