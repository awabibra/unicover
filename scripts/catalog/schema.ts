import { z } from 'zod';

const isoAlpha2 = z.string().regex(/^[A-Z]{2}$/);
const languageTag = z
  .string()
  .regex(/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/);
const iscedCode = z.string().regex(/^[0-9]{2,4}$/);
const url = z.string().url().refine(
  (value) => value.startsWith('https://') || value.startsWith('http://'),
  'Only HTTP(S) source URLs are accepted',
);
const verifiedAt = z.string().datetime({ offset: true });

const evidenceClaim = z.enum([
  'university_identity',
  'recognition',
  'program_identity',
  'subject_classification',
  'application',
  'teaching_language',
  'duration_and_mode',
  'intake_and_deadline',
  'cost',
  'admissions',
]);

const sourceEvidence = z.object({
  url,
  publisher: z.string().min(1),
  claim: evidenceClaim,
  official: z.literal(true),
  verifiedAt,
});

const university = z.object({
  id: z.string().uuid(),
  canonicalName: z.string().min(1),
  aliases: z.array(z.string().min(1)).default([]),
  countryCode: isoAlpha2,
  destinationRegion: z.enum(['Europe', 'Asia', 'Africa', 'Pacific']),
  city: z.string().min(1),
  coordinates: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  }),
  institutionType: z.enum([
    'public',
    'private_nonprofit',
    'private_for_profit',
    'public_private',
    'other',
  ]),
  officialWebsiteUrl: url.nullable(),
  recognitionStatus: z.enum([
    'recognized',
    'provisionally_recognized',
    'not_found',
    'not_applicable',
  ]).nullable(),
  catalogStatus: z.enum(['draft', 'verified', 'archived']),
  lastVerifiedAt: verifiedAt.nullable(),
  sources: z.array(sourceEvidence).default([]),
});

const intake = z.object({
  name: z.string().min(1),
  academicYearStart: z.number().int().min(2000).max(2200),
  startsOn: z.string().date().nullable(),
  applicationOpensOn: z.string().date().nullable(),
  applicationDeadline: z.string().date().nullable(),
  deadlineType: z.enum(['fixed', 'rolling', 'not_published']),
  applicationStatus: z.enum(['upcoming', 'open', 'rolling', 'closed']),
  active: z.boolean(),
});

const offering = z.object({
  studyMode: z.enum(['on_campus', 'hybrid', 'online']),
  campus: z.string().min(1).nullable(),
  durationMonths: z.number().int().positive().max(120),
  active: z.boolean(),
  intakes: z.array(intake),
});

const costPeriod = z.object({
  academicYearStart: z.number().int().min(2000).max(2200),
  currencyCode: z.string().regex(/^[A-Z]{3}$/),
  audience: z.literal('international'),
  current: z.boolean(),
  requiredFeesComplete: z.boolean(),
  items: z.array(z.object({
    feeType: z.enum([
      'tuition',
      'application',
      'registration',
      'student_services',
      'laboratory',
      'insurance',
      'other_required',
    ]),
    label: z.string().min(1),
    amount: z.number().nonnegative(),
    cadence: z.enum([
      'one_time',
      'per_year',
      'per_semester',
      'per_credit',
      'total_program',
    ]),
    required: z.boolean(),
  })),
});

const requirementSet = z.object({
  qualificationSystemCode: z.string().regex(/^[A-Z0-9][A-Z0-9_-]{1,31}$/),
  diplomaCountryCode: isoAlpha2.nullable(),
  academicYearStart: z.number().int().min(2000).max(2200),
  active: z.boolean(),
  residencyScope: z.enum(['global', 'restricted']),
  eligibleResidencyCountryCodes: z.array(isoAlpha2),
  age: z.object({
    minimum: z.number().int().nonnegative().nullable(),
    maximum: z.number().int().positive().nullable(),
  }),
  academicRequirements: z.array(z.object({
    credentialName: z.string().min(1),
    metric: z.enum([
      'grade',
      'gpa',
      'points',
      'percentage',
      'pass',
      'other',
    ]),
    comparator: z.enum(['gte', 'gt', 'eq', 'pass', 'described']),
    threshold: z.number().nullable(),
    scaleMaximum: z.number().positive().nullable(),
    description: z.string().min(1).nullable(),
  })).min(1),
  subjectRequirements: z.array(z.object({
    subjectName: z.string().min(1),
    minimumGrade: z.string().min(1).nullable(),
    required: z.boolean(),
  })),
  languageRequirements: z.array(z.object({
    languageTag,
    testCode: z.string().min(1),
    minimumOverall: z.number().nullable(),
    exemption: z.string().min(1).nullable(),
  })),
  testRequirements: z.array(z.object({
    testCode: z.string().min(1),
    status: z.enum(['required', 'optional', 'not_required']),
    minimumScore: z.number().nullable(),
  })),
});

const program = z.object({
  id: z.string().uuid(),
  universityId: z.string().uuid(),
  exactTitle: z.string().min(1),
  degreeLevel: z.literal("Bachelor's"),
  subjectCodes: z.array(iscedCode),
  teachingLanguages: z.array(languageTag),
  officialProgramUrl: url.nullable(),
  officialApplicationUrl: url.nullable(),
  catalogStatus: z.enum([
    'verified_matchable',
    'discovery_only',
    'draft',
    'archived',
  ]),
  lastVerifiedAt: verifiedAt.nullable(),
  offerings: z.array(offering),
  costPeriods: z.array(costPeriod),
  requirementSets: z.array(requirementSet),
  sources: z.array(sourceEvidence).default([]),
});

export const catalogManifestSchema = z.object({
  schemaVersion: z.literal(1),
  generatedAt: verifiedAt,
  universities: z.array(university),
  programs: z.array(program),
}).superRefine((catalog, context) => {
  const universityIds = new Set<string>();
  const programIds = new Set<string>();

  for (const [index, item] of catalog.universities.entries()) {
    if (universityIds.has(item.id)) {
      context.addIssue({
        code: 'custom',
        path: ['universities', index, 'id'],
        message: 'Duplicate university ID',
      });
    }
    universityIds.add(item.id);

    if (item.catalogStatus !== 'verified') continue;
    const claims = new Set(item.sources.map((source) => source.claim));
    if (!item.officialWebsiteUrl || !item.lastVerifiedAt) {
      context.addIssue({
        code: 'custom',
        path: ['universities', index],
        message: 'Verified universities require an official URL and date',
      });
    }
    if (!claims.has('university_identity')) {
      context.addIssue({
        code: 'custom',
        path: ['universities', index, 'sources'],
        message: 'Verified universities require official identity evidence',
      });
    }
  }

  const universityById = new Map(
    catalog.universities.map((item) => [item.id, item]),
  );

  for (const [index, item] of catalog.programs.entries()) {
    if (programIds.has(item.id)) {
      context.addIssue({
        code: 'custom',
        path: ['programs', index, 'id'],
        message: 'Duplicate program ID',
      });
    }
    programIds.add(item.id);

    const parent = universityById.get(item.universityId);
    if (!parent) {
      context.addIssue({
        code: 'custom',
        path: ['programs', index, 'universityId'],
        message: 'Program references an unknown university',
      });
      continue;
    }

    const isPublic = item.catalogStatus === 'discovery_only'
      || item.catalogStatus === 'verified_matchable';
    if (!isPublic) continue;

    const claims = new Set(item.sources.map((source) => source.claim));
    if (parent.catalogStatus !== 'verified') {
      context.addIssue({
        code: 'custom',
        path: ['programs', index, 'universityId'],
        message: 'Public programs require a verified university',
      });
    }
    if (
      !item.officialProgramUrl
      || !item.lastVerifiedAt
      || item.subjectCodes.length === 0
      || item.teachingLanguages.length === 0
    ) {
      context.addIssue({
        code: 'custom',
        path: ['programs', index],
        message:
          'Public programs require an official URL, verification date, subject, and teaching language',
      });
    }
    for (const claim of [
      'program_identity',
      'subject_classification',
      'teaching_language',
    ] as const) {
      if (!claims.has(claim)) {
        context.addIssue({
          code: 'custom',
          path: ['programs', index, 'sources'],
          message: `Public program is missing ${claim} evidence`,
        });
      }
    }

    if (item.catalogStatus !== 'verified_matchable') continue;

    const hasOffering = item.offerings.some((entry) => entry.active);
    const hasIntake = item.offerings.some((entry) =>
      entry.active && entry.intakes.some((entryIntake) =>
        entryIntake.active
        && ['upcoming', 'open', 'rolling'].includes(
          entryIntake.applicationStatus,
        )
        && (
          entryIntake.deadlineType === 'rolling'
          || entryIntake.applicationDeadline !== null
        )
      )
    );
    const hasCost = item.costPeriods.some((period) =>
      period.current
      && period.requiredFeesComplete
      && period.items.some((cost) => cost.feeType === 'tuition')
    );
    const hasRequirements = item.requirementSets.some((set) => set.active);

    if (
      !item.officialApplicationUrl
      || !hasOffering
      || !hasIntake
      || !hasCost
      || !hasRequirements
    ) {
      context.addIssue({
        code: 'custom',
        path: ['programs', index],
        message:
          'Matchable programs require an application URL, active offering/intake, complete international cost, and active requirements',
      });
    }
    for (const claim of [
      'application',
      'duration_and_mode',
      'intake_and_deadline',
      'cost',
      'admissions',
    ] as const) {
      if (!claims.has(claim)) {
        context.addIssue({
          code: 'custom',
          path: ['programs', index, 'sources'],
          message: `Matchable program is missing ${claim} evidence`,
        });
      }
    }
  }
});

export type CatalogManifest = z.infer<typeof catalogManifestSchema>;
