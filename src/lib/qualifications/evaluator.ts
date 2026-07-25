import type {
  EvaluationStatus,
  ProgramEligibilityEvaluation,
  RouteEvaluation,
  RuleEvaluation,
} from '@/types/qualifications';

export type NativeScale = {
  id: string;
  direction:
    | 'higher_is_better'
    | 'lower_is_better'
    | 'ordered_labels'
    | 'pass_fail';
  passing_numeric: number | null;
  bands: Array<{
    id: string;
    sort_rank: number;
    is_passing: boolean | null;
  }>;
};

export type NativeValue = {
  scale_id: string | null;
  numeric: number | null;
  band_id: string | null;
  raw: string;
};

export type EvaluatorCredential = {
  id: string;
  qualification_system_id: string | null;
  review_state:
    | 'verified'
    | 'provisionally_mapped'
    | 'needs_review'
    | 'unsupported';
  completion_status: 'completed' | 'in_progress';
  result_kind: 'final' | 'predicted';
  overall: NativeValue;
  subjects: Array<{
    id: string;
    secondary_subject_id: string | null;
    subject_level_id: string | null;
    value: NativeValue;
  }>;
};

export type EvaluatorAssessment = {
  id: string;
  assessment_definition_id: string | null;
  category: 'language' | 'standardized';
  result_kind: 'final' | 'predicted';
  overall: NativeValue;
  components: Array<{
    assessment_component_id: string;
    value: NativeValue;
  }>;
};

type Comparator =
  | 'meets_or_better'
  | 'strictly_better'
  | 'equal'
  | 'pass';

type NativeThreshold = {
  scale_id: string | null;
  comparator: Comparator;
  threshold_numeric: number | null;
  threshold_band_id: string | null;
};

export type EvaluatorRoute = {
  id: string;
  qualification_system_id: string;
  minimum_age: number | null;
  maximum_age: number | null;
  residency_scope: 'global' | 'restricted';
  residency_rules: Array<{
    country_code: string;
    eligibility: 'eligible' | 'ineligible';
  }>;
  academic_requirements: Array<
    | ({
      id: string;
      kind: 'overall_result';
    } & NativeThreshold)
    | {
      id: string;
      kind: 'credential_awarded';
      scale_id: null;
      comparator: 'pass';
      threshold_numeric: null;
      threshold_band_id: null;
    }
    | {
      id: string;
      kind: 'grade_profile';
      scale_id: string;
      comparator: 'meets_or_better';
      threshold_numeric: null;
      threshold_band_id: null;
      required_bands: Array<{
        id: string;
        position: number;
        minimum_band_id: string;
      }>;
    }
  >;
  subject_groups: Array<{
    id: string;
    operator: 'all' | 'any' | 'at_least';
    minimum_satisfied: number | null;
    requirements: Array<{
      id: string;
      secondary_subject_id: string;
      subject_level_id: string | null;
    } & NativeThreshold>;
  }>;
  assessment_groups: Array<{
    id: string;
    category: 'language' | 'standardized';
    operator: 'all' | 'any' | 'at_least';
    minimum_satisfied: number | null;
    requirements: Array<{
      id: string;
      assessment_definition_id: string;
      overall: NativeThreshold;
      components: Array<{
        id: string;
        assessment_component_id: string;
        threshold: NativeThreshold;
      }>;
    }>;
  }>;
};

export type ProgramEvaluationInput = {
  program_id: string;
  applicant_age: number | null;
  residency_country_code: string | null;
  credentials: EvaluatorCredential[];
  assessments: EvaluatorAssessment[];
  routes: EvaluatorRoute[];
  scales: NativeScale[];
  evaluated_at?: string;
};

const statusRank: Record<EvaluationStatus, number> = {
  meets: 5,
  provisionally_meets: 4,
  needs_review: 3,
  insufficient_data: 2,
  does_not_meet: 1,
};

function result(
  ruleId: string,
  domain: RuleEvaluation['domain'],
  status: EvaluationStatus,
  reasonCode: string,
  applicantEvidenceIds: string[] = [],
): RuleEvaluation {
  return {
    rule_id: ruleId,
    domain,
    status,
    reason_code: reasonCode,
    applicant_evidence_ids: applicantEvidenceIds,
  };
}

function compareNativeValue(
  ruleId: string,
  domain: RuleEvaluation['domain'],
  value: NativeValue,
  threshold: NativeThreshold,
  scales: Map<string, NativeScale>,
  evidenceIds: string[],
): RuleEvaluation {
  if (!threshold.scale_id || !value.scale_id) {
    return result(
      ruleId,
      domain,
      'insufficient_data',
      'native_scale_missing',
      evidenceIds,
    );
  }
  if (value.scale_id !== threshold.scale_id) {
    return result(
      ruleId,
      domain,
      'needs_review',
      'cross_scale_comparison_forbidden',
      evidenceIds,
    );
  }

  const scale = scales.get(value.scale_id);
  if (!scale) {
    return result(
      ruleId,
      domain,
      'needs_review',
      'unverified_native_scale',
      evidenceIds,
    );
  }

  if (threshold.comparator === 'pass') {
    if (value.band_id) {
      const band = scale.bands.find((candidate) => candidate.id === value.band_id);
      if (!band || band.is_passing === null) {
        return result(
          ruleId,
          domain,
          'needs_review',
          'passing_standard_not_structured',
          evidenceIds,
        );
      }
      return result(
        ruleId,
        domain,
        band.is_passing ? 'meets' : 'does_not_meet',
        band.is_passing ? 'native_pass' : 'native_fail',
        evidenceIds,
      );
    }
    return result(
      ruleId,
      domain,
      'needs_review',
      'passing_standard_not_structured',
      evidenceIds,
    );
  }

  if (
    value.numeric !== null
    && threshold.threshold_numeric !== null
  ) {
    let passed = false;
    if (threshold.comparator === 'equal') {
      passed = value.numeric === threshold.threshold_numeric;
    } else if (scale.direction === 'higher_is_better') {
      passed = threshold.comparator === 'strictly_better'
        ? value.numeric > threshold.threshold_numeric
        : value.numeric >= threshold.threshold_numeric;
    } else if (scale.direction === 'lower_is_better') {
      passed = threshold.comparator === 'strictly_better'
        ? value.numeric < threshold.threshold_numeric
        : value.numeric <= threshold.threshold_numeric;
    } else {
      return result(
        ruleId,
        domain,
        'needs_review',
        'numeric_direction_invalid',
        evidenceIds,
      );
    }
    return result(
      ruleId,
      domain,
      passed ? 'meets' : 'does_not_meet',
      passed ? 'native_threshold_met' : 'native_threshold_not_met',
      evidenceIds,
    );
  }

  if (value.band_id && threshold.threshold_band_id) {
    const applicantBand = scale.bands.find(
      (candidate) => candidate.id === value.band_id,
    );
    const thresholdBand = scale.bands.find(
      (candidate) => candidate.id === threshold.threshold_band_id,
    );
    if (!applicantBand || !thresholdBand) {
      return result(
        ruleId,
        domain,
        'needs_review',
        'grade_band_not_in_scale',
        evidenceIds,
      );
    }
    const passed = threshold.comparator === 'equal'
      ? applicantBand.sort_rank === thresholdBand.sort_rank
      : threshold.comparator === 'strictly_better'
        ? applicantBand.sort_rank < thresholdBand.sort_rank
        : applicantBand.sort_rank <= thresholdBand.sort_rank;
    return result(
      ruleId,
      domain,
      passed ? 'meets' : 'does_not_meet',
      passed ? 'native_grade_band_met' : 'native_grade_band_not_met',
      evidenceIds,
    );
  }

  return result(
    ruleId,
    domain,
    'insufficient_data',
    'structured_result_missing',
    evidenceIds,
  );
}

function groupStatus(
  operator: 'all' | 'any' | 'at_least',
  minimumSatisfied: number | null,
  rules: RuleEvaluation[],
): EvaluationStatus {
  const meetsCount = rules.filter((rule) => rule.status === 'meets').length;
  const provisionalCount = rules.filter(
    (rule) => rule.status === 'provisionally_meets',
  ).length;
  const required = operator === 'all'
    ? rules.length
    : operator === 'any'
      ? 1
      : minimumSatisfied ?? rules.length;

  if (meetsCount >= required) return 'meets';
  if (meetsCount + provisionalCount >= required) {
    return 'provisionally_meets';
  }
  if (rules.some((rule) => rule.status === 'needs_review')) return 'needs_review';
  if (rules.some((rule) => rule.status === 'insufficient_data')) {
    return 'insufficient_data';
  }
  return 'does_not_meet';
}

function evaluateCredentialRoute(
  route: EvaluatorRoute,
  credential: EvaluatorCredential,
  assessments: EvaluatorAssessment[],
  scales: Map<string, NativeScale>,
  applicantAge: number | null,
  residencyCountryCode: string | null,
): RouteEvaluation {
  const rules: RuleEvaluation[] = [];

  if (credential.review_state !== 'verified') {
    return {
      requirement_set_id: route.id,
      credential_id: credential.id,
      status: 'needs_review',
      basis: 'unresolved',
      rules: [
        result(
          route.id,
          'overall',
          'needs_review',
          'credential_mapping_not_verified',
          [credential.id],
        ),
      ],
    };
  }

  for (const academic of route.academic_requirements) {
    if (academic.kind === 'credential_awarded') {
      if (credential.completion_status !== 'completed') {
        rules.push(result(
          academic.id,
          'overall',
          'insufficient_data',
          'credential_in_progress',
          [credential.id],
        ));
        continue;
      }

      const awardScale = credential.overall.scale_id
        ? scales.get(credential.overall.scale_id)
        : undefined;
      if (
        awardScale
        && credential.overall.numeric !== null
        && awardScale.passing_numeric !== null
      ) {
        rules.push(compareNativeValue(
          academic.id,
          'overall',
          credential.overall,
          {
            scale_id: awardScale.id,
            comparator: 'meets_or_better',
            threshold_numeric: awardScale.passing_numeric,
            threshold_band_id: null,
          },
          scales,
          [credential.id],
        ));
      } else if (
        awardScale
        && credential.overall.band_id
        && awardScale.bands.some(
          (band) =>
            band.id === credential.overall.band_id
            && band.is_passing !== null,
        )
      ) {
        rules.push(compareNativeValue(
          academic.id,
          'overall',
          credential.overall,
          {
            scale_id: awardScale.id,
            comparator: 'pass',
            threshold_numeric: null,
            threshold_band_id: null,
          },
          scales,
          [credential.id],
        ));
      } else {
        rules.push(result(
          academic.id,
          'overall',
          'needs_review',
          'credential_pass_not_structured',
          [credential.id],
        ));
      }
      continue;
    }

    if (academic.kind === 'overall_result') {
      rules.push(compareNativeValue(
        academic.id,
        'overall',
        credential.overall,
        academic,
        scales,
        [credential.id],
      ));
      continue;
    }

    const scale = scales.get(academic.scale_id);
    if (!scale) {
      rules.push(result(
        academic.id,
        'grade_profile',
        'needs_review',
        'unverified_native_scale',
        [credential.id],
      ));
      continue;
    }
    const rankedSubjects = credential.subjects
      .filter(
        (subject) =>
          subject.value.scale_id === academic.scale_id
          && subject.value.band_id,
      )
      .map((subject) => ({
        subject,
        band: scale.bands.find(
          (band) => band.id === subject.value.band_id,
        ),
      }))
      .filter(
        (entry): entry is {
          subject: EvaluatorCredential['subjects'][number];
          band: NativeScale['bands'][number];
        } => Boolean(entry.band),
      )
      .sort((left, right) => left.band.sort_rank - right.band.sort_rank);

    const profileRules = [...academic.required_bands]
      .sort((left, right) => left.position - right.position)
      .map((required, index) => compareNativeValue(
        required.id,
        'grade_profile',
        rankedSubjects[index]?.subject.value ?? {
          scale_id: academic.scale_id,
          numeric: null,
          band_id: null,
          raw: '',
        },
        {
          scale_id: academic.scale_id,
          comparator: 'meets_or_better',
          threshold_numeric: null,
          threshold_band_id: required.minimum_band_id,
        },
        scales,
        rankedSubjects[index] ? [rankedSubjects[index].subject.id] : [],
      ));
    rules.push(...profileRules);
  }

  for (const group of route.subject_groups) {
    const subjectRules = group.requirements.map((requirement) => {
      const candidates = credential.subjects.filter(
        (subject) =>
          subject.secondary_subject_id === requirement.secondary_subject_id
          && (
            requirement.subject_level_id === null
            || subject.subject_level_id === requirement.subject_level_id
          ),
      );
      if (candidates.length === 0) {
        return result(
          requirement.id,
          'subject',
          'insufficient_data',
          'required_subject_missing',
        );
      }
      return candidates
        .map((subject) => compareNativeValue(
          requirement.id,
          'subject',
          subject.value,
          requirement,
          scales,
          [subject.id],
        ))
        .sort((left, right) => statusRank[right.status] - statusRank[left.status])[0];
    });
    rules.push(...subjectRules);
    const status = groupStatus(
      group.operator,
      group.minimum_satisfied,
      subjectRules,
    );
    if (status !== 'meets') {
      rules.push(result(
        group.id,
        'subject',
        status,
        'subject_group_not_met',
        subjectRules.flatMap((rule) => rule.applicant_evidence_ids),
      ));
    }
  }

  for (const group of route.assessment_groups) {
    const assessmentRules = group.requirements.map((requirement) => {
      const attempts = assessments.filter(
        (attempt) =>
          attempt.category === group.category
          && attempt.assessment_definition_id ===
            requirement.assessment_definition_id,
      );
      if (attempts.length === 0) {
        return result(
          requirement.id,
          group.category === 'language' ? 'language' : 'standardized_test',
          'insufficient_data',
          'assessment_missing',
        );
      }
      const attemptResults = attempts.map((attempt) => {
        const overall = compareNativeValue(
          requirement.id,
          group.category === 'language' ? 'language' : 'standardized_test',
          attempt.overall,
          requirement.overall,
          scales,
          [attempt.id],
        );
        const components = requirement.components.map((component) => {
          const score = attempt.components.find(
            (candidate) =>
              candidate.assessment_component_id ===
              component.assessment_component_id,
          );
          return compareNativeValue(
            component.id,
            group.category === 'language' ? 'language' : 'standardized_test',
            score?.value ?? {
              scale_id: component.threshold.scale_id,
              numeric: null,
              band_id: null,
              raw: '',
            },
            component.threshold,
            scales,
            score ? [attempt.id] : [],
          );
        });
        let attemptStatus: EvaluationStatus = [overall, ...components].every(
          (rule) => rule.status === 'meets',
        )
          ? 'meets'
          : [overall, ...components].some(
            (rule) => rule.status === 'needs_review',
          )
            ? 'needs_review'
            : [overall, ...components].some(
              (rule) => rule.status === 'insufficient_data',
            )
              ? 'insufficient_data'
              : 'does_not_meet';
        if (attemptStatus === 'meets' && attempt.result_kind === 'predicted') {
          attemptStatus = 'provisionally_meets';
        } else if (
          attemptStatus === 'does_not_meet'
          && attempt.result_kind === 'predicted'
        ) {
          attemptStatus = 'needs_review';
        }
        return result(
          requirement.id,
          group.category === 'language' ? 'language' : 'standardized_test',
          attemptStatus,
          attemptStatus === 'meets'
            ? 'assessment_requirement_met'
            : 'assessment_requirement_not_met',
          [attempt.id],
        );
      });
      return attemptResults.sort(
        (left, right) => statusRank[right.status] - statusRank[left.status],
      )[0];
    });
    rules.push(...assessmentRules);
    const status = groupStatus(
      group.operator,
      group.minimum_satisfied,
      assessmentRules,
    );
    if (status !== 'meets') {
      rules.push(result(
        group.id,
        group.category === 'language' ? 'language' : 'standardized_test',
        status,
        'assessment_group_not_met',
        assessmentRules.flatMap((rule) => rule.applicant_evidence_ids),
      ));
    }
  }

  if (route.minimum_age !== null || route.maximum_age !== null) {
    const ageMeets = applicantAge !== null
      && (route.minimum_age === null || applicantAge >= route.minimum_age)
      && (route.maximum_age === null || applicantAge <= route.maximum_age);
    rules.push(result(
      `${route.id}:age`,
      'age',
      applicantAge === null
        ? 'insufficient_data'
        : ageMeets ? 'meets' : 'does_not_meet',
      applicantAge === null
        ? 'age_missing'
        : ageMeets ? 'age_requirement_met' : 'age_requirement_not_met',
    ));
  }

  if (route.residency_scope === 'restricted') {
    const matchingRule = route.residency_rules.find(
      (rule) => rule.country_code === residencyCountryCode,
    );
    rules.push(result(
      `${route.id}:residency`,
      'residency',
      residencyCountryCode === null
        ? 'insufficient_data'
        : matchingRule?.eligibility === 'eligible'
          ? 'meets'
          : 'does_not_meet',
      residencyCountryCode === null
        ? 'residency_missing'
        : matchingRule?.eligibility === 'eligible'
          ? 'residency_eligible'
          : 'residency_ineligible',
    ));
  }

  let status: EvaluationStatus = 'meets';
  if (rules.some((rule) => rule.status === 'does_not_meet')) {
    status = credential.result_kind === 'predicted'
      ? 'needs_review'
      : 'does_not_meet';
  } else if (rules.some((rule) => rule.status === 'needs_review')) {
    status = 'needs_review';
  } else if (rules.some((rule) => rule.status === 'insufficient_data')) {
    status = 'insufficient_data';
  } else if (
    rules.some((rule) => rule.status === 'provisionally_meets')
  ) {
    status = 'provisionally_meets';
  } else if (
    credential.result_kind === 'predicted'
    || credential.completion_status === 'in_progress'
  ) {
    status = 'provisionally_meets';
  }

  return {
    requirement_set_id: route.id,
    credential_id: credential.id,
    status,
    basis:
      credential.result_kind === 'predicted'
      || credential.completion_status === 'in_progress'
        ? 'predicted'
        : 'final',
    rules,
  };
}

export function evaluateProgramEligibility(
  input: ProgramEvaluationInput,
): ProgramEligibilityEvaluation {
  const scales = new Map(input.scales.map((scale) => [scale.id, scale]));
  const routeEvaluations: RouteEvaluation[] = [];

  for (const route of input.routes) {
    const mappedCredentials = input.credentials.filter(
      (credential) =>
        credential.qualification_system_id === route.qualification_system_id,
    );

    if (mappedCredentials.length === 0) {
      const unresolvedCredential = input.credentials.find(
        (credential) =>
          credential.review_state === 'needs_review'
          || credential.review_state === 'provisionally_mapped',
      );
      routeEvaluations.push({
        requirement_set_id: route.id,
        credential_id: unresolvedCredential?.id ?? null,
        status: unresolvedCredential ? 'needs_review' : 'insufficient_data',
        basis: 'unresolved',
        rules: [
          result(
            route.id,
            'overall',
            unresolvedCredential ? 'needs_review' : 'insufficient_data',
            unresolvedCredential
              ? 'unresolved_credential_may_apply'
              : 'qualification_route_not_supplied',
            unresolvedCredential ? [unresolvedCredential.id] : [],
          ),
        ],
      });
      continue;
    }

    const evaluations = mappedCredentials.map((credential) =>
      evaluateCredentialRoute(
        route,
        credential,
        input.assessments,
        scales,
        input.applicant_age,
        input.residency_country_code,
      ));
    routeEvaluations.push(...evaluations);
  }

  const evaluatedCredentials = new Set(
    routeEvaluations
      .map((route) => route.credential_id)
      .filter((id): id is string => id !== null),
  );
  const unresolvedOutsideRoutes = input.credentials.some(
    (credential) =>
      !evaluatedCredentials.has(credential.id)
      && (
        credential.review_state === 'needs_review'
        || credential.review_state === 'provisionally_mapped'
      ),
  );

  const best = [...routeEvaluations].sort(
    (left, right) => statusRank[right.status] - statusRank[left.status],
  )[0];
  let status = best?.status ?? 'insufficient_data';
  if (
    unresolvedOutsideRoutes
    && (status === 'does_not_meet' || routeEvaluations.length === 0)
  ) {
    status = 'needs_review';
  }

  return {
    program_id: input.program_id,
    status,
    selected_requirement_set_id:
      best && statusRank[best.status] === statusRank[status]
        ? best.requirement_set_id
        : null,
    evaluated_at: input.evaluated_at ?? new Date().toISOString(),
    routes: routeEvaluations,
  };
}
