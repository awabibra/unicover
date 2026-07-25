import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Languages,
  MapPin,
} from 'lucide-react';
import type {
  CatalogProgram,
  FullUniversityPin,
} from '@/types/university';

function formatStudyMode(program: CatalogProgram): string {
  if (!program.study_mode) {
    return 'Study mode not yet published';
  }

  return {
    on_campus: 'On campus',
    hybrid: 'Hybrid',
    online: 'Online',
  }[program.study_mode];
}

function formatTuition(program: CatalogProgram): string {
  const cost = program.international_cost;
  if (!cost) {
    return 'International tuition not yet verified';
  }

  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: cost.currency_code,
    maximumFractionDigits: 0,
  }).format(cost.tuition_amount);
}

function formatAcademicRequirement(
  requirement: CatalogProgram['requirement_sets'][number][
    'academic_requirements'
  ][number],
): string {
  if (requirement.requirement_text) {
    return requirement.requirement_text;
  }
  if (requirement.requirement_kind === 'credential_awarded') {
    return 'Credential must be awarded';
  }
  if (requirement.requirement_kind === 'grade_profile') {
    return `Best ${requirement.required_subject_count ?? requirement.grade_profile.length} subjects: ${requirement.grade_profile.join('')}`;
  }
  const threshold =
    requirement.threshold_grade ?? requirement.threshold_numeric;
  return `${requirement.scale_name ?? 'Native result'}: ${requirement.comparator} ${threshold ?? 'published standard'}`;
}

function ProgramCard({ program }: { program: CatalogProgram }) {
  const discoveryOnly = program.catalog_status === 'discovery_only';

  return (
    <article className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-200">
              Bachelor&apos;s
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                discoveryOnly
                  ? 'bg-amber-500/15 text-amber-200'
                  : 'bg-emerald-500/15 text-emerald-200'
              }`}
            >
              {discoveryOnly
                ? 'Discovery only'
                : 'Requirements and cost verified'}
            </span>
          </div>
          <h2 className="text-2xl font-semibold text-white">
            {program.title}
          </h2>
        </div>
        <a
          href={program.official_program_url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-white transition hover:bg-white/10"
        >
          Official program page
          <ExternalLink size={15} />
        </a>
      </div>

      <dl className="mt-6 grid gap-4 text-sm text-zinc-300 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-zinc-500">Teaching language</dt>
          <dd className="mt-1 flex items-center gap-2">
            <Languages size={15} />
            {program.teaching_languages.join(', ')}
          </dd>
        </div>
        <div>
          <dt className="text-zinc-500">Duration and mode</dt>
          <dd className="mt-1">
            {program.duration_months
              ? `${program.duration_months} months · `
              : ''}
            {formatStudyMode(program)}
          </dd>
        </div>
        <div>
          <dt className="text-zinc-500">Campus</dt>
          <dd className="mt-1">{program.campus ?? 'Not yet published'}</dd>
        </div>
        <div>
          <dt className="text-zinc-500">International tuition</dt>
          <dd className="mt-1">{formatTuition(program)}</dd>
        </div>
      </dl>

      {program.subjects.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {program.subjects.map((subject) => (
            <span
              key={subject.code}
              className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-300"
            >
              {subject.name} · ISCED-F {subject.code}
            </span>
          ))}
        </div>
      )}

      {program.active_intakes.length > 0 && (
        <div className="mt-6 border-t border-white/10 pt-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <CalendarDays size={16} />
            Verified active intakes
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {program.active_intakes.map((intake) => (
              <div
                key={intake.id}
                className="rounded-2xl bg-black/20 px-4 py-3 text-sm text-zinc-300"
              >
                <div className="font-medium text-white">
                  {intake.name} {intake.academic_year_start}/
                  {String(intake.academic_year_start + 1).slice(-2)}
                </div>
                <div className="mt-1 text-zinc-500">
                  {intake.deadline_type === 'rolling'
                    ? 'Rolling applications'
                    : intake.application_deadline
                      ? `Deadline ${new Date(
                        intake.application_deadline,
                      ).toLocaleDateString()}`
                      : 'Deadline not published'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {program.requirement_sets.length > 0 && (
        <div className="mt-6 border-t border-white/10 pt-5">
          <h3 className="text-sm font-semibold text-white">
            Verified admissions by qualification
          </h3>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            {program.requirement_sets.map((requirementSet) => (
              <div
                key={requirementSet.id}
                className="rounded-2xl bg-black/20 px-4 py-4 text-sm text-zinc-300"
              >
                <div className="font-medium text-white">
                  {requirementSet.qualification_system.name}
                  {requirementSet.route_label
                    ? ` · ${requirementSet.route_label}`
                    : ''}
                </div>
                <div className="mt-1 text-xs text-zinc-500">
                  Requirements for {requirementSet.academic_year_start}/
                  {String(requirementSet.academic_year_start + 1).slice(-2)}
                  {requirementSet.diploma_country_code
                    ? ` · Diploma ${requirementSet.diploma_country_code}`
                    : ' · Global qualification'}
                </div>
                <ul className="mt-3 space-y-1">
                  {requirementSet.academic_requirements.map((requirement) => (
                    <li key={requirement.id}>
                      {formatAcademicRequirement(requirement)}
                    </li>
                  ))}
                  {requirementSet.subject_requirements.map((requirement) => (
                    <li key={requirement.id}>
                      {requirement.subject_name}
                      {requirement.subject_level
                        ? ` (${requirement.subject_level})`
                        : ''}
                      {(
                        requirement.threshold_grade !== null
                        || requirement.threshold_numeric !== null
                      )
                        ? `: ${requirement.comparator} ${
                          requirement.threshold_grade
                          ?? requirement.threshold_numeric
                        }`
                        : ''}
                    </li>
                  ))}
                  {requirementSet.assessment_requirements.map((requirement) => (
                    <li key={requirement.id}>
                      {requirement.assessment_name}: {requirement.comparator}{' '}
                      {requirement.threshold_numeric}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {program.international_cost?.required_fees.length ? (
        <div className="mt-6 border-t border-white/10 pt-5">
          <h3 className="text-sm font-semibold text-white">
            Verified required fees
          </h3>
          <ul className="mt-3 grid gap-2 text-sm text-zinc-300 sm:grid-cols-2">
            {program.international_cost.required_fees.map((fee) => (
              <li key={`${fee.fee_type}-${fee.label}`}>
                {fee.label}: {new Intl.NumberFormat('en', {
                  style: 'currency',
                  currency: program.international_cost?.currency_code,
                  maximumFractionDigits: 0,
                }).format(fee.amount)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs text-zinc-500">
        <span>
          Last verified{' '}
          {new Date(program.last_verified_at).toLocaleDateString()}
        </span>
        {discoveryOnly ? (
          <span>
            This opportunity is not used for compatibility decisions.
          </span>
        ) : program.official_application_url ? (
          <a
            href={program.official_application_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-emerald-300 hover:text-emerald-200"
          >
            Official application instructions
            <ExternalLink size={13} />
          </a>
        ) : null}
      </div>
    </article>
  );
}

export default function UniversityDeepDiveClient({
  university,
}: {
  university: FullUniversityPin;
}) {
  return (
    <main className="min-h-screen bg-[#08080d] px-5 py-10 text-white sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/regions"
          className="inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to regions
        </Link>

        <header className="mt-8 rounded-[2rem] border border-white/10 bg-gradient-to-br from-violet-500/10 to-transparent p-7 sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-3 text-sm text-zinc-400">
                <span className="inline-flex items-center gap-2">
                  <MapPin size={16} />
                  {university.city}, {university.country}
                </span>
                <span className="inline-flex items-center gap-2">
                  <Building2 size={16} />
                  {university.institution_type.replaceAll('_', ' ')}
                </span>
              </div>
              <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight sm:text-6xl">
                {university.canonical_name}
              </h1>
              <div className="mt-5 flex items-center gap-2 text-sm text-emerald-300">
                <CheckCircle2 size={16} />
                Official identity verified{' '}
                {new Date(university.last_verified_at).toLocaleDateString()}
              </div>
            </div>
            <a
              href={university.official_website_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-black transition hover:bg-zinc-200"
            >
              Official university website
              <ExternalLink size={16} />
            </a>
          </div>
        </header>

        <section className="mt-10">
          <div className="mb-5 flex items-center gap-3">
            <GraduationCap className="text-violet-300" />
            <div>
              <h2 className="text-2xl font-semibold">Bachelor programs</h2>
              <p className="text-sm text-zinc-500">
                Only current, officially sourced opportunities are shown.
              </p>
            </div>
          </div>
          <div className="space-y-5">
            {university.programs.map((program) => (
              <ProgramCard key={program.id} program={program} />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
