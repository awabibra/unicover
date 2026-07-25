import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import {
  evaluateProgramEligibility,
  type EvaluatorCredential,
  type EvaluatorRoute,
  type NativeScale,
} from '../src/lib/qualifications/evaluator';
import { secondaryCredentialDraftSchema } from '../src/lib/qualifications/schemas';

const repositoryRoot = path.resolve(import.meta.dirname, '..');

async function read(relativePath: string) {
  return readFile(path.join(repositoryRoot, relativePath), 'utf8');
}

const scales: NativeScale[] = [
  {
    id: 'ib-total',
    direction: 'higher_is_better',
    passing_numeric: null,
    bands: [],
  },
  {
    id: 'ib-subject',
    direction: 'higher_is_better',
    passing_numeric: null,
    bands: [],
  },
  {
    id: 'a-level',
    direction: 'ordered_labels',
    passing_numeric: null,
    bands: [
      { id: 'a-star', sort_rank: 1, is_passing: true },
      { id: 'a', sort_rank: 2, is_passing: true },
      { id: 'b', sort_rank: 3, is_passing: true },
      { id: 'c', sort_rank: 4, is_passing: true },
      { id: 'u', sort_rank: 5, is_passing: false },
    ],
  },
  {
    id: 'abitur',
    direction: 'lower_is_better',
    passing_numeric: 4,
    bands: [],
  },
  {
    id: 'percentage',
    direction: 'higher_is_better',
    passing_numeric: 40,
    bands: [],
  },
  {
    id: 'wassce',
    direction: 'ordered_labels',
    passing_numeric: null,
    bands: [
      { id: 'a1', sort_rank: 1, is_passing: null },
      { id: 'b3', sort_rank: 3, is_passing: null },
      { id: 'c6', sort_rank: 6, is_passing: null },
      { id: 'f9', sort_rank: 9, is_passing: null },
    ],
  },
];

function credential(
  overrides: Partial<EvaluatorCredential> = {},
): EvaluatorCredential {
  return {
    id: 'credential',
    qualification_system_id: 'qualification',
    review_state: 'verified',
    completion_status: 'completed',
    result_kind: 'final',
    overall: {
      scale_id: 'percentage',
      numeric: 80,
      band_id: null,
      raw: '80%',
    },
    subjects: [],
    ...overrides,
  };
}

function route(overrides: Partial<EvaluatorRoute> = {}): EvaluatorRoute {
  return {
    id: 'route',
    qualification_system_id: 'qualification',
    minimum_age: null,
    maximum_age: null,
    residency_scope: 'global',
    residency_rules: [],
    academic_requirements: [],
    subject_groups: [],
    assessment_groups: [],
    ...overrides,
  };
}

function evaluate(
  credentials: EvaluatorCredential[],
  routes: EvaluatorRoute[],
) {
  return evaluateProgramEligibility({
    program_id: 'program',
    applicant_age: null,
    residency_country_code: 'QA',
    credentials,
    assessments: [],
    routes,
    scales,
    evaluated_at: '2026-07-25T00:00:00.000Z',
  });
}

test('native numeric systems preserve their own direction and scale', () => {
  const cases = [
    {
      label: 'IB points',
      scaleId: 'ib-total',
      value: 36,
      threshold: 34,
      qualification: 'ib',
    },
    {
      label: 'German Abitur lower-is-better grade',
      scaleId: 'abitur',
      value: 2.1,
      threshold: 2.5,
      qualification: 'abitur',
    },
    {
      label: 'Qatar percentage',
      scaleId: 'percentage',
      value: 88,
      threshold: 80,
      qualification: 'qatar',
    },
    {
      label: 'Bhutan percentage',
      scaleId: 'percentage',
      value: 64,
      threshold: 60,
      qualification: 'bhutan',
    },
  ];

  for (const fixture of cases) {
    const result = evaluate(
      [
        credential({
          qualification_system_id: fixture.qualification,
          overall: {
            scale_id: fixture.scaleId,
            numeric: fixture.value,
            band_id: null,
            raw: String(fixture.value),
          },
        }),
      ],
      [
        route({
          qualification_system_id: fixture.qualification,
          academic_requirements: [{
            id: `${fixture.label}-overall`,
            kind: 'overall_result',
            scale_id: fixture.scaleId,
            comparator: 'meets_or_better',
            threshold_numeric: fixture.threshold,
            threshold_band_id: null,
          }],
        }),
      ],
    );
    assert.equal(result.status, 'meets', fixture.label);
  }
});

test('A-Level grade profiles compare ordered native grades', () => {
  const result = evaluate(
    [
      credential({
        qualification_system_id: 'a-levels',
        overall: {
          scale_id: null,
          numeric: null,
          band_id: null,
          raw: 'AAB',
        },
        subjects: ['a', 'a', 'b'].map((bandId, index) => ({
          id: `subject-${index}`,
          secondary_subject_id: `subject-${index}`,
          subject_level_id: 'a-level-subject',
          value: {
            scale_id: 'a-level',
            numeric: null,
            band_id: bandId,
            raw: bandId.toUpperCase(),
          },
        })),
      }),
    ],
    [
      route({
        qualification_system_id: 'a-levels',
        academic_requirements: [{
          id: 'aab',
          kind: 'grade_profile',
          scale_id: 'a-level',
          comparator: 'meets_or_better',
          threshold_numeric: null,
          threshold_band_id: null,
          required_bands: [
            { id: 'aab-1', position: 1, minimum_band_id: 'a' },
            { id: 'aab-2', position: 2, minimum_band_id: 'a' },
            { id: 'aab-3', position: 3, minimum_band_id: 'b' },
          ],
        }],
      }),
    ],
  );

  assert.equal(result.status, 'meets');
});

test('WASSCE subject grades and subject prerequisites are independent', () => {
  const passing = credential({
    qualification_system_id: 'wassce-system',
    overall: {
      scale_id: null,
      numeric: null,
      band_id: null,
      raw: 'Certificate awarded',
    },
    subjects: [{
      id: 'math-grade',
      secondary_subject_id: 'math',
      subject_level_id: null,
      value: {
        scale_id: 'wassce',
        numeric: null,
        band_id: 'b3',
        raw: 'B3',
      },
    }],
  });
  const wassceRoute = route({
    qualification_system_id: 'wassce-system',
    subject_groups: [{
      id: 'math-group',
      operator: 'all',
      minimum_satisfied: null,
      requirements: [{
        id: 'math-rule',
        secondary_subject_id: 'math',
        subject_level_id: null,
        scale_id: 'wassce',
        comparator: 'meets_or_better',
        threshold_numeric: null,
        threshold_band_id: 'c6',
      }],
    }],
  });

  assert.equal(evaluate([passing], [wassceRoute]).status, 'meets');

  const wrongSubject = {
    ...passing,
    subjects: [{
      ...passing.subjects[0],
      secondary_subject_id: 'history',
    }],
  };
  assert.equal(
    evaluate([wrongSubject], [wassceRoute]).status,
    'insufficient_data',
  );
});

test('a subject failure is not hidden by a passing overall result', () => {
  const result = evaluate(
    [
      credential({
        qualification_system_id: 'ib',
        overall: {
          scale_id: 'ib-total',
          numeric: 38,
          band_id: null,
          raw: '38',
        },
        subjects: [{
          id: 'ib-math',
          secondary_subject_id: 'math',
          subject_level_id: 'hl',
          value: {
            scale_id: 'ib-subject',
            numeric: 4,
            band_id: null,
            raw: '4',
          },
        }],
      }),
    ],
    [
      route({
        qualification_system_id: 'ib',
        academic_requirements: [{
          id: 'ib-overall',
          kind: 'overall_result',
          scale_id: 'ib-total',
          comparator: 'meets_or_better',
          threshold_numeric: 34,
          threshold_band_id: null,
        }],
        subject_groups: [{
          id: 'ib-subject-group',
          operator: 'all',
          minimum_satisfied: null,
          requirements: [{
            id: 'ib-math-rule',
            secondary_subject_id: 'math',
            subject_level_id: 'hl',
            scale_id: 'ib-subject',
            comparator: 'meets_or_better',
            threshold_numeric: 5,
            threshold_band_id: null,
          }],
        }],
      }),
    ],
  );

  assert.equal(result.status, 'does_not_meet');
  assert.equal(
    result.routes[0].rules.find((rule) => rule.rule_id === 'ib-math-rule')
      ?.status,
    'does_not_meet',
  );
});

test('predicted evidence is provisional and never a final pass', () => {
  const predicted = credential({
    result_kind: 'predicted',
    completion_status: 'in_progress',
  });
  const result = evaluate(
    [predicted],
    [route({
      academic_requirements: [{
        id: 'percentage-overall',
        kind: 'overall_result',
        scale_id: 'percentage',
        comparator: 'meets_or_better',
        threshold_numeric: 75,
        threshold_band_id: null,
      }],
    })],
  );

  assert.equal(result.status, 'provisionally_meets');
});

test('credential-award rules require a structured native passing result', () => {
  const awardedRoute = route({
    qualification_system_id: 'abitur-system',
    academic_requirements: [{
      id: 'credential-pass',
      kind: 'credential_awarded',
      scale_id: null,
      comparator: 'pass',
      threshold_numeric: null,
      threshold_band_id: null,
    }],
  });
  const passing = credential({
    qualification_system_id: 'abitur-system',
    overall: {
      scale_id: 'abitur',
      numeric: 3.2,
      band_id: null,
      raw: '3.2',
    },
  });
  const failing = credential({
    qualification_system_id: 'abitur-system',
    overall: {
      scale_id: 'abitur',
      numeric: 4.7,
      band_id: null,
      raw: '4.7',
    },
  });

  assert.equal(evaluate([passing], [awardedRoute]).status, 'meets');
  assert.equal(evaluate([failing], [awardedRoute]).status, 'does_not_meet');
});

test('unknown credentials remain usable and return needs_review', () => {
  const unknown = credential({
    qualification_system_id: null,
    review_state: 'needs_review',
    overall: {
      scale_id: null,
      numeric: null,
      band_id: null,
      raw: 'Provincial Leaving Certificate — Distinction',
    },
  });

  assert.equal(evaluate([unknown], [route()]).status, 'needs_review');
});

test('cross-scale comparisons are forbidden instead of converted', () => {
  const result = evaluate(
    [
      credential({
        overall: {
          scale_id: 'abitur',
          numeric: 1.8,
          band_id: null,
          raw: '1.8',
        },
      }),
    ],
    [route({
      academic_requirements: [{
        id: 'percentage-overall',
        kind: 'overall_result',
        scale_id: 'percentage',
        comparator: 'meets_or_better',
        threshold_numeric: 80,
        threshold_band_id: null,
      }],
    })],
  );

  assert.equal(result.status, 'needs_review');
  assert.equal(
    result.routes[0].rules[0].reason_code,
    'cross_scale_comparison_forbidden',
  );
});

test('the best valid credential route wins without ranking programs', () => {
  const failing = credential({
    id: 'failing',
    overall: {
      scale_id: 'percentage',
      numeric: 60,
      band_id: null,
      raw: '60',
    },
  });
  const passing = credential({
    id: 'passing',
    overall: {
      scale_id: 'percentage',
      numeric: 90,
      band_id: null,
      raw: '90',
    },
  });
  const result = evaluate(
    [failing, passing],
    [route({
      academic_requirements: [{
        id: 'overall',
        kind: 'overall_result',
        scale_id: 'percentage',
        comparator: 'meets_or_better',
        threshold_numeric: 75,
        threshold_band_id: null,
      }],
    })],
  );

  assert.equal(result.status, 'meets');
  assert.equal(result.selected_requirement_set_id, 'route');
});

test('unknown-diploma drafts preserve raw data without a fake GPA', () => {
  const parsed = secondaryCredentialDraftSchema.parse({
    claimed_qualification_system_id: null,
    diploma_country_code: 'KI',
    exact_credential_name: 'Island Secondary Completion Award',
    awarding_body_id: null,
    awarding_body_name_raw: 'Local Examinations Council',
    awarding_body_unknown: false,
    completion_status: 'in_progress',
    graduation_year: 2027,
    result_kind: 'predicted',
    overall_grading_scale_id: null,
    original_scale_name: 'School-reported descriptors',
    raw_result: 'Predicted strong pass',
    overall_numeric_value: null,
    overall_grade_band_id: null,
    school_name: null,
    school_country_code: 'KI',
    school_city: null,
    school_website_url: null,
    capture_method: 'manual',
    applicant_confirmed_at: null,
    is_primary: true,
    subjects: [],
  });

  assert.equal(parsed.diploma_country_code, 'KI');
  assert.equal(parsed.raw_result, 'Predicted strong pass');
  assert.equal('gpa' in parsed, false);
});

test('Stage 4 migration is reversible, provenance-led, and non-destructive', async () => {
  const migration = await read(
    'supabase/migrations/20260725104858_stage_4_universal_qualifications.sql',
  );

  for (const fixture of [
    'IB_DIPLOMA',
    'GB_A_LEVELS',
    'DE_ABITUR',
    'FR_BACCALAUREAT',
    'QA_SECONDARY',
    'GH_WASSCE',
    'BT_CLASS_XII',
  ]) {
    assert.match(migration, new RegExp(`'${fixture}'`), fixture);
  }
  assert.match(migration, /legacy_stage3_program_academic_requirements/);
  assert.match(migration, /Recognition evidence only/);
  assert.match(migration, /cross-table integrity/i);
  assert.match(migration, /AI-extracted credentials require human review/);
  assert.match(migration, /complete sourced native-scale qualification route/);
  assert.doesNotMatch(
    migration,
    /\bdelete\s+from\s+public\.(?:programs|universities|user_profiles)\b/i,
  );
  assert.doesNotMatch(migration, /\btruncate\b/i);
  assert.doesNotMatch(
    migration,
    /\b(?:conversion_factor|converted_grade|universal_gpa)\b/i,
  );
});

test('production onboarding and saves do not use deprecated flat academics', async () => {
  const sources = await Promise.all([
    read('src/store/useOnboardingStore.ts'),
    read('src/app/actions/profileActions.ts'),
    read('src/app/onboarding/step-2/page.tsx'),
    read('src/app/onboarding/step-4/page.tsx'),
  ]);
  const activeFlow = sources.join('\n');

  for (const deprecated of [
    'baseline_gpa',
    'academic_score',
    'academic_grades',
    'strongest_subjects',
    'formal_english_cert',
    'standardized_test',
    'curriculum:',
  ]) {
    assert.doesNotMatch(activeFlow, new RegExp(deprecated), deprecated);
  }
  assert.match(activeFlow, /My diploma isn(?:'|&apos;)t listed/);
  assert.match(activeFlow, /CountryCombobox/);
  assert.match(activeFlow, /secondary_credentials/);
  assert.match(activeFlow, /assessment_attempts/);
  const nestedSetters = sources[0].match(
    /setSecondaryCredentials:[\s\S]+?setTargetRegions:/,
  )?.[0];
  assert.ok(nestedSetters);
  assert.doesNotMatch(nestedSetters, /autoSync/);
});

test('mapping decisions are service-owned and eligibility stays server-side', async () => {
  const migration = await read(
    'supabase/migrations/20260725104858_stage_4_universal_qualifications.sql',
  );
  const action = await read('src/app/actions/eligibilityActions.ts');

  assert.match(
    migration,
    /grant select on table public\.applicant_credential_mappings\s+to authenticated;/,
  );
  assert.doesNotMatch(
    migration,
    /grant select,\s*insert,\s*update,\s*delete on table\s+public\.applicant_credential_mappings\s+to authenticated;/,
  );
  assert.match(action, /^'use server';/);
  assert.match(action, /\.eq\('catalog_status', 'verified_matchable'\)/);
  assert.doesNotMatch(action, /createServiceRoleSupabaseClient/);
});

test('database types expose every Stage 4 canonical relation', async () => {
  const types = await read('src/types/database.generated.ts');
  for (const table of [
    'qualification_sources',
    'awarding_bodies',
    'qualification_system_countries',
    'qualification_aliases',
    'qualification_grading_scales',
    'qualification_grade_bands',
    'secondary_subjects',
    'qualification_subject_levels',
    'assessment_definitions',
    'assessment_scales',
    'assessment_components',
    'qualification_equivalencies',
    'applicant_secondary_credentials',
    'applicant_credential_subjects',
    'applicant_credential_mappings',
    'applicant_assessment_attempts',
    'applicant_assessment_scores',
    'program_grade_profile_requirements',
    'program_subject_requirement_groups',
    'program_assessment_requirement_groups',
    'program_assessment_requirements',
    'program_assessment_component_requirements',
  ]) {
    assert.match(types, new RegExp(`\\b${table}: DatabaseTable<`), table);
  }
});
