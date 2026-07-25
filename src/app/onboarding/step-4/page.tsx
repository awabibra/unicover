'use client';

import { useEffect, useMemo, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import {
  deleteSecondaryCredential,
  loadApplicantQualificationProfile,
  saveSecondaryCredential,
} from '@/app/actions/qualificationActions';
import { CountryCombobox } from '@/components/CountryCombobox';
import { AssessmentAttemptForm } from '@/components/onboarding/AssessmentAttemptForm';
import { useSupabase } from '@/hooks/useSupabase';
import {
  fetchQualificationRegistry,
  fetchSecondarySubjects,
} from '@/lib/supabase/qualifications';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import type { SecondarySubjectRow } from '@/types/database';
import type {
  CredentialSubjectDraft,
  QualificationRegistryOption,
  SecondaryCredentialDraft,
} from '@/types/qualifications';

function blankCredential(): SecondaryCredentialDraft {
  return {
    claimed_qualification_system_id: null,
    diploma_country_code: '',
    exact_credential_name: '',
    awarding_body_id: null,
    awarding_body_name_raw: null,
    awarding_body_unknown: false,
    completion_status: 'in_progress',
    graduation_year: new Date().getFullYear() + 1,
    result_kind: 'predicted',
    overall_grading_scale_id: null,
    original_scale_name: '',
    raw_result: '',
    overall_numeric_value: null,
    overall_grade_band_id: null,
    school_name: null,
    school_country_code: null,
    school_city: null,
    school_website_url: null,
    capture_method: 'manual',
    applicant_confirmed_at: null,
    is_primary: true,
    subjects: [],
  };
}

function blankSubject(): CredentialSubjectDraft {
  return {
    secondary_subject_id: null,
    raw_subject_name: '',
    subject_level_id: null,
    raw_level: null,
    grading_scale_id: null,
    raw_grade: '',
    numeric_grade: null,
    grade_band_id: null,
  };
}

export default function OnboardingStep4() {
  const router = useRouter();
  const { supabase, isLoading } = useSupabase();
  const credentials = useOnboardingStore(
    (state) => state.secondary_credentials,
  );
  const setCredentials = useOnboardingStore(
    (state) => state.setSecondaryCredentials,
  );
  const attempts = useOnboardingStore((state) => state.assessment_attempts);
  const setAttempts = useOnboardingStore(
    (state) => state.setAssessmentAttempts,
  );
  const [registry, setRegistry] = useState<QualificationRegistryOption[]>([]);
  const [subjects, setSubjects] = useState<SecondarySubjectRow[]>([]);
  const [draft, setDraft] = useState<SecondaryCredentialDraft>(
    blankCredential,
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    let active = true;
    Promise.all([
      fetchQualificationRegistry(supabase),
      fetchSecondarySubjects(supabase),
      loadApplicantQualificationProfile(),
    ])
      .then(([qualificationOptions, subjectOptions, profileResult]) => {
        if (!active) return;
        setRegistry(qualificationOptions);
        setSubjects(subjectOptions);
        if (!profileResult.success) {
          throw new Error(profileResult.error);
        }
        setCredentials(profileResult.data.credentials);
        setAttempts(profileResult.data.assessments);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Unable to load qualification registry.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isLoading, setAttempts, setCredentials, supabase]);

  const selectedSystem = useMemo(
    () =>
      registry.find(
        (candidate) => candidate.id === draft.claimed_qualification_system_id,
      ),
    [draft.claimed_qualification_system_id, registry],
  );
  const overallScale = selectedSystem?.scales.find(
    (scale) => scale.applies_to === 'overall' || scale.applies_to === 'both',
  );
  const subjectScale = selectedSystem?.scales.find(
    (scale) => scale.applies_to === 'subject' || scale.applies_to === 'both',
  );

  function chooseQualification(id: string) {
    const system = registry.find((candidate) => candidate.id === id);
    const scale = system?.scales.find(
      (candidate) =>
        candidate.applies_to === 'overall'
        || candidate.applies_to === 'both',
    );
    setDraft((current) => ({
      ...current,
      claimed_qualification_system_id: system?.id ?? null,
      diploma_country_code:
        system?.diploma_country_code ?? current.diploma_country_code,
      exact_credential_name: system?.name ?? '',
      awarding_body_id: system?.awarding_body.id ?? null,
      awarding_body_name_raw: system?.awarding_body.name ?? null,
      awarding_body_unknown: false,
      overall_grading_scale_id: scale?.id ?? null,
      original_scale_name: scale?.name ?? '',
      overall_numeric_value: null,
      overall_grade_band_id: null,
      raw_result: '',
      capture_method: system ? 'registry_selection' : 'manual',
      subjects: [],
    }));
  }

  function updateSubject(
    index: number,
    update: Partial<CredentialSubjectDraft>,
  ) {
    setDraft((current) => ({
      ...current,
      subjects: current.subjects.map((subject, currentIndex) =>
        currentIndex === index ? { ...subject, ...update } : subject,
      ),
    }));
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    const result = await saveSecondaryCredential(draft);
    setSaving(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    const saved = { ...draft, id: result.data.id };
    setCredentials([
      ...credentials.map((credential) => ({
        ...credential,
        is_primary: saved.is_primary ? false : credential.is_primary,
      })),
      saved,
    ]);
    setDraft({
      ...blankCredential(),
      is_primary: false,
    });
  }

  async function handleDeleteCredential(credentialId: string) {
    setError(null);
    const result = await deleteSecondaryCredential(credentialId);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setCredentials(
      credentials.filter((credential) => credential.id !== credentialId),
    );
  }

  const complete =
    draft.diploma_country_code.length === 2
    && draft.exact_credential_name.trim() !== ''
    && (
      draft.awarding_body_id !== null
      || Boolean(draft.awarding_body_name_raw?.trim())
      || draft.awarding_body_unknown
    )
    && draft.original_scale_name.trim() !== ''
    && draft.raw_result.trim() !== ''
    && draft.subjects.every(
      (subject) =>
        subject.raw_subject_name.trim() !== ''
        && subject.raw_grade.trim() !== '',
    );

  return (
    <motion.main
      exit={{ opacity: 0, y: -10 }}
      className="min-h-screen bg-[#0A0A0A] px-6 pb-32 pt-20 text-zinc-400"
    >
      <div className="pointer-events-none fixed left-1/2 top-1/2 h-[700px] w-[700px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#7C3AED]/10 blur-[130px]" />
      <div className="relative z-10 mx-auto max-w-4xl">
        <header className="mb-9 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-white md:text-5xl">
            Your secondary qualifications
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-zinc-500">
            Enter results exactly as awarded. Unlisted diplomas remain usable
            and are sent for review—never converted or automatically rejected.
          </p>
        </header>

        {credentials.length > 0 && (
          <section className="mb-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] p-5">
            <h2 className="text-sm font-semibold text-emerald-100">
              Saved credentials
            </h2>
            <ul className="mt-3 space-y-2">
              {credentials.map((credential) => (
                <li
                  key={credential.id ?? credential.exact_credential_name}
                  className="flex items-center justify-between rounded-xl bg-black/20 px-4 py-3 text-sm"
                >
                  <span className="text-white">
                    {credential.exact_credential_name}
                    <span className="ml-2 text-zinc-500">
                      {credential.diploma_country_code} ·{' '}
                      {credential.raw_result}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    {credential.is_primary && (
                      <span className="rounded-full bg-emerald-500/10 px-2 py-1 text-xs text-emerald-200">
                        Primary
                      </span>
                    )}
                    {credential.id && (
                      <button
                        type="button"
                        aria-label="Delete saved credential"
                        onClick={() =>
                          void handleDeleteCredential(credential.id!)}
                        className="rounded-full p-2 text-zinc-500 hover:bg-red-500/10 hover:text-red-300"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 md:p-7">
          <div className="grid gap-5 md:grid-cols-2">
            <label className="text-xs text-zinc-400">
              Qualification
              <select
                value={draft.claimed_qualification_system_id ?? 'other'}
                onChange={(event) => chooseQualification(event.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#121212] px-3 py-3 text-sm text-white"
              >
                <option value="other">My diploma isn&apos;t listed</option>
                {registry.map((system) => (
                  <option key={system.id} value={system.id}>
                    {system.name}
                  </option>
                ))}
              </select>
            </label>
            <CountryCombobox
              label="Diploma country"
              value={draft.diploma_country_code || null}
              onChange={(countryCode) =>
                setDraft((current) => ({
                  ...current,
                  diploma_country_code: countryCode ?? '',
                }))}
            />
            <label className="text-xs text-zinc-400">
              Exact credential name
              <input
                value={draft.exact_credential_name}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    exact_credential_name: event.target.value,
                  }))}
                className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white"
              />
            </label>
            <div className="text-xs text-zinc-400">
              <label htmlFor="awarding-body">Awarding body</label>
              <input
                id="awarding-body"
                value={draft.awarding_body_name_raw ?? ''}
                disabled={Boolean(selectedSystem) || draft.awarding_body_unknown}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    awarding_body_name_raw: event.target.value || null,
                    awarding_body_unknown: false,
                  }))}
                placeholder="Board, ministry, school, or unknown"
                className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white disabled:opacity-60"
              />
              {!selectedSystem && (
                <label className="mt-2 flex items-center gap-2 text-zinc-500">
                  <input
                    type="checkbox"
                    checked={draft.awarding_body_unknown}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        awarding_body_unknown: event.target.checked,
                        awarding_body_name_raw: event.target.checked
                          ? null
                          : current.awarding_body_name_raw,
                      }))}
                  />
                  I do not know the awarding body
                </label>
              )}
            </div>
            <label className="text-xs text-zinc-400">
              Completion
              <select
                value={draft.completion_status}
                onChange={(event) => {
                  const status = event.target.value as
                    | 'completed'
                    | 'in_progress';
                  setDraft((current) => ({
                    ...current,
                    completion_status: status,
                    result_kind: status === 'completed' ? 'final' : 'predicted',
                  }));
                }}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#121212] px-3 py-3 text-sm text-white"
              >
                <option value="completed">Completed · final result</option>
                <option value="in_progress">In progress · predicted result</option>
              </select>
            </label>
            <label className="text-xs text-zinc-400">
              Graduation year
              <input
                type="number"
                min="1950"
                max="2200"
                value={draft.graduation_year}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    graduation_year: Number(event.target.value),
                  }))}
                className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white"
              />
            </label>
            <label className="text-xs text-zinc-400">
              Original grading scale
              <input
                value={draft.original_scale_name}
                disabled={Boolean(overallScale)}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    original_scale_name: event.target.value,
                  }))}
                placeholder="For example: 0–100, 1.0–6.0, A*–E"
                className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white disabled:opacity-60"
              />
            </label>
            <label className="text-xs text-zinc-400">
              {draft.result_kind === 'predicted' ? 'Predicted' : 'Final'} result
              {overallScale?.value_type === 'ordinal' ? (
                <select
                  value={draft.overall_grade_band_id ?? ''}
                  onChange={(event) => {
                    const band = overallScale.bands.find(
                      (candidate) => candidate.id === event.target.value,
                    );
                    setDraft((current) => ({
                      ...current,
                      overall_grade_band_id: band?.id ?? null,
                      raw_result: band?.code ?? '',
                    }));
                  }}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#121212] px-3 py-3 text-sm text-white"
                >
                  <option value="">Select original grade</option>
                  {overallScale.bands.map((band) => (
                    <option key={band.id} value={band.id}>
                      {band.code}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={overallScale?.value_type === 'numeric' ? 'number' : 'text'}
                  min={overallScale?.numeric_min ?? undefined}
                  max={overallScale?.numeric_max ?? undefined}
                  value={draft.raw_result}
                  onChange={(event) => {
                    const value = event.target.value;
                    const numeric = Number(value);
                    setDraft((current) => ({
                      ...current,
                      raw_result: value,
                      overall_numeric_value:
                        overallScale?.value_type === 'numeric'
                        && Number.isFinite(numeric)
                          ? numeric
                          : null,
                    }));
                  }}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white"
                />
              )}
            </label>
            <label className="text-xs text-zinc-400">
              School name <span className="text-zinc-600">(optional)</span>
              <input
                value={draft.school_name ?? ''}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    school_name: event.target.value || null,
                  }))}
                className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white"
              />
            </label>
            <CountryCombobox
              label="School country (optional)"
              value={draft.school_country_code}
              onChange={(countryCode) =>
                setDraft((current) => ({
                  ...current,
                  school_country_code: countryCode,
                }))}
            />
            <label className="text-xs text-zinc-400">
              School city <span className="text-zinc-600">(optional)</span>
              <input
                value={draft.school_city ?? ''}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    school_city: event.target.value || null,
                  }))}
                className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white"
              />
            </label>
            <label className="text-xs text-zinc-400">
              School website <span className="text-zinc-600">(optional)</span>
              <input
                type="url"
                value={draft.school_website_url ?? ''}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    school_website_url: event.target.value || null,
                  }))}
                className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white"
              />
            </label>
          </div>

          <div className="mt-7 border-t border-white/10 pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-medium text-white">Subjects and grades</h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Subject prerequisites are evaluated separately from the
                  overall result.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft((current) => ({
                    ...current,
                    subjects: [
                      ...current.subjects,
                      {
                        ...blankSubject(),
                        grading_scale_id: subjectScale?.id ?? null,
                      },
                    ],
                  }))}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-white"
              >
                <Plus size={15} />
                Add subject
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {draft.subjects.map((subject, index) => (
                <div
                  key={index}
                  className="grid gap-3 rounded-2xl bg-black/20 p-4 md:grid-cols-[1.2fr_1fr_1fr_auto]"
                >
                  <label className="text-xs text-zinc-400">
                    Subject
                    <select
                      value={subject.secondary_subject_id ?? 'other'}
                      onChange={(event) => {
                        const selected = subjects.find(
                          (candidate) => candidate.id === event.target.value,
                        );
                        updateSubject(index, {
                          secondary_subject_id: selected?.id ?? null,
                          raw_subject_name: selected?.canonical_name ?? '',
                        });
                      }}
                      className="mt-1 w-full rounded-xl border border-white/10 bg-[#121212] px-3 py-2.5 text-sm text-white"
                    >
                      <option value="other">Other subject</option>
                      {subjects.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.canonical_name}
                        </option>
                      ))}
                    </select>
                    {subject.secondary_subject_id === null && (
                      <input
                        value={subject.raw_subject_name}
                        onChange={(event) =>
                          updateSubject(index, {
                            raw_subject_name: event.target.value,
                          })}
                        placeholder="Exact subject name"
                        className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-white"
                      />
                    )}
                  </label>
                  <label className="text-xs text-zinc-400">
                    Level
                    <select
                      value={subject.subject_level_id ?? 'other'}
                      onChange={(event) => {
                        const selected = selectedSystem?.subject_levels.find(
                          (level) => level.id === event.target.value,
                        );
                        updateSubject(index, {
                          subject_level_id: selected?.id ?? null,
                          raw_level: selected?.name ?? null,
                        });
                      }}
                      className="mt-1 w-full rounded-xl border border-white/10 bg-[#121212] px-3 py-2.5 text-sm text-white"
                    >
                      <option value="other">Not specified</option>
                      {selectedSystem?.subject_levels.map((level) => (
                        <option key={level.id} value={level.id}>
                          {level.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs text-zinc-400">
                    Grade
                    {subjectScale?.value_type === 'ordinal' ? (
                      <select
                        value={subject.grade_band_id ?? ''}
                        onChange={(event) => {
                          const band = subjectScale.bands.find(
                            (candidate) => candidate.id === event.target.value,
                          );
                          updateSubject(index, {
                            grade_band_id: band?.id ?? null,
                            raw_grade: band?.code ?? '',
                          });
                        }}
                        className="mt-1 w-full rounded-xl border border-white/10 bg-[#121212] px-3 py-2.5 text-sm text-white"
                      >
                        <option value="">Select grade</option>
                        {subjectScale.bands.map((band) => (
                          <option key={band.id} value={band.id}>
                            {band.code}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={subjectScale?.value_type === 'numeric' ? 'number' : 'text'}
                        value={subject.raw_grade}
                        onChange={(event) => {
                          const value = event.target.value;
                          const numeric = Number(value);
                          updateSubject(index, {
                            raw_grade: value,
                            numeric_grade:
                              subjectScale?.value_type === 'numeric'
                              && Number.isFinite(numeric)
                                ? numeric
                                : null,
                          });
                        }}
                        className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-white"
                      />
                    )}
                  </label>
                  <button
                    type="button"
                    aria-label="Remove subject"
                    onClick={() =>
                      setDraft((current) => ({
                        ...current,
                        subjects: current.subjects.filter(
                          (_candidate, currentIndex) => currentIndex !== index,
                        ),
                      }))}
                    className="self-end rounded-full p-3 text-zinc-500 hover:bg-red-500/10 hover:text-red-300"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {error && <p className="mt-4 text-sm text-red-300">{error}</p>}
          <button
            type="button"
            disabled={!complete || saving}
            onClick={handleSave}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-violet-600 px-6 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-30"
          >
            <Save size={16} />
            {saving ? 'Saving…' : 'Save credential'}
          </button>
        </section>

        <div className="mt-6">
          <AssessmentAttemptForm
            category="standardized"
            attempts={attempts}
            onChange={setAttempts}
          />
        </div>

        <div className="mt-8 flex justify-end">
          <button
            type="button"
            disabled={credentials.length === 0}
            onClick={() => router.push('/onboarding/step-5')}
            className="rounded-full bg-white px-7 py-3 text-sm font-semibold text-black disabled:cursor-not-allowed disabled:opacity-30"
          >
            Continue
          </button>
        </div>
      </div>
    </motion.main>
  );
}
