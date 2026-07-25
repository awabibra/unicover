'use client';

import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  deleteAssessmentAttempt,
  saveAssessmentAttempt,
} from '@/app/actions/qualificationActions';
import { useSupabase } from '@/hooks/useSupabase';
import {
  fetchAssessmentRegistry,
  type AssessmentRegistryOption,
} from '@/lib/supabase/qualifications';
import type {
  AssessmentAttemptDraft,
  AssessmentScoreDraft,
} from '@/types/qualifications';

type Props = {
  category: 'language' | 'standardized';
  attempts: AssessmentAttemptDraft[];
  onChange: (attempts: AssessmentAttemptDraft[]) => void;
};

function blankAttempt(
  category: Props['category'],
): AssessmentAttemptDraft {
  return {
    assessment_definition_id: null,
    category,
    raw_test_name: '',
    attempt_status: 'completed',
    test_date: null,
    grading_scale_id: null,
    raw_overall_score: null,
    overall_numeric_score: null,
    result_kind: 'final',
    capture_method: 'manual',
    applicant_confirmed_at: null,
    scores: [],
  };
}

export function AssessmentAttemptForm({
  category,
  attempts,
  onChange,
}: Props) {
  const { supabase, isLoading } = useSupabase();
  const [registry, setRegistry] = useState<AssessmentRegistryOption[]>([]);
  const [draft, setDraft] = useState(() => blankAttempt(category));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    let active = true;
    fetchAssessmentRegistry(supabase, category)
      .then((options) => {
        if (active) setRegistry(options);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Unable to load assessment registry.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [category, isLoading, supabase]);

  const definition = useMemo(
    () =>
      registry.find(
        (candidate) => candidate.id === draft.assessment_definition_id,
      ),
    [draft.assessment_definition_id, registry],
  );
  const overallScale = definition?.scales.find((scale) =>
    scale.code.endsWith('TOTAL')
    || scale.code.endsWith('BAND')
    || scale.code.endsWith('COMPOSITE'),
  ) ?? definition?.scales[0];

  function chooseDefinition(id: string) {
    const selected = registry.find((candidate) => candidate.id === id);
    const scale = selected?.scales.find((candidate) =>
      candidate.code.endsWith('TOTAL')
      || candidate.code.endsWith('BAND')
      || candidate.code.endsWith('COMPOSITE'),
    ) ?? selected?.scales[0];
    setDraft({
      ...blankAttempt(category),
      assessment_definition_id: selected?.id ?? null,
      raw_test_name: selected?.canonical_name ?? '',
      grading_scale_id: scale?.id ?? null,
      capture_method: selected ? 'registry_selection' : 'manual',
      scores: (selected?.components ?? []).map((component) => ({
        assessment_component_id: component.id,
        grading_scale_id: component.grading_scale_id,
        raw_score: '',
        numeric_score: 0,
      })),
    });
  }

  function updateComponent(componentId: string, rawValue: string) {
    const numericValue = Number(rawValue);
    setDraft((current) => ({
      ...current,
      scores: current.scores.map((score) =>
        score.assessment_component_id === componentId
          ? {
            ...score,
            raw_score: rawValue,
            numeric_score: Number.isFinite(numericValue) ? numericValue : 0,
          }
          : score,
      ),
    }));
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    const result = await saveAssessmentAttempt(draft);
    setSaving(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    onChange([...attempts, { ...draft, id: result.data.id }]);
    setDraft(blankAttempt(category));
  }

  async function handleDelete(attempt: AssessmentAttemptDraft) {
    if (attempt.id) {
      const result = await deleteAssessmentAttempt(attempt.id);
      if (!result.success) {
        setError(result.error);
        return;
      }
    }
    onChange(attempts.filter((candidate) => candidate !== attempt));
  }

  const complete =
    draft.raw_test_name.trim() !== ''
    && (
      draft.attempt_status === 'planned'
      || (
        draft.raw_overall_score !== null
        && draft.raw_overall_score.trim() !== ''
        && draft.overall_numeric_score !== null
      )
    )
    && (
      draft.attempt_status === 'planned'
      || draft.scores.every((score) => score.raw_score.trim() !== '')
    );

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="font-medium text-white">
            {category === 'language'
              ? 'Language tests'
              : 'Standardized tests'}
          </h3>
          <p className="mt-1 text-xs text-zinc-500">
            Scores stay on the original test scale. Unknown tests are kept
            as raw information.
          </p>
        </div>
        <span className="rounded-full bg-violet-500/10 px-3 py-1 text-xs text-violet-200">
          Optional
        </span>
      </div>

      {attempts.length > 0 && (
        <ul className="mt-4 space-y-2 text-sm text-zinc-300">
          {attempts
            .filter((attempt) => attempt.category === category)
            .map((attempt) => (
              <li
                key={attempt.id ?? attempt.raw_test_name}
                className="flex items-center justify-between rounded-xl bg-black/20 px-3 py-2"
              >
                <span>
                  {attempt.raw_test_name}
                  {attempt.raw_overall_score
                    ? ` · ${attempt.raw_overall_score}`
                    : ' · planned'}
                </span>
                <button
                  type="button"
                  aria-label="Delete assessment"
                  onClick={() =>
                    void handleDelete(attempt)
                  }
                  className="text-zinc-500 hover:text-red-300"
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
        </ul>
      )}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-zinc-400">
          Test
          <select
            value={draft.assessment_definition_id ?? 'other'}
            onChange={(event) => chooseDefinition(event.target.value)}
            className="mt-1 w-full rounded-xl border border-white/10 bg-[#121212] px-3 py-2.5 text-sm text-white"
          >
            <option value="other">Other / not listed</option>
            {registry.map((option) => (
              <option key={option.id} value={option.id}>
                {option.canonical_name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-zinc-400">
          Exact test name
          <input
            value={draft.raw_test_name}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                raw_test_name: event.target.value,
              }))}
            className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-white"
          />
        </label>
        <label className="text-xs text-zinc-400">
          Status
          <select
            value={draft.attempt_status}
            onChange={(event) => {
              const status = event.target.value as 'completed' | 'planned';
              setDraft((current) => ({
                ...current,
                attempt_status: status,
                result_kind: status === 'planned' ? 'predicted' : 'final',
                raw_overall_score:
                  status === 'planned' ? null : current.raw_overall_score,
                overall_numeric_score:
                  status === 'planned' ? null : current.overall_numeric_score,
                scores:
                  status === 'planned'
                    ? []
                    : definition?.components.map((component) => ({
                      assessment_component_id: component.id,
                      grading_scale_id: component.grading_scale_id,
                      raw_score: '',
                      numeric_score: 0,
                    })) ?? [],
              }));
            }}
            className="mt-1 w-full rounded-xl border border-white/10 bg-[#121212] px-3 py-2.5 text-sm text-white"
          >
            <option value="completed">Completed</option>
            <option value="planned">Planned</option>
          </select>
        </label>
        <label className="text-xs text-zinc-400">
          {draft.attempt_status === 'planned'
            ? 'Planned test date'
            : 'Test date'}
          <input
            type="date"
            value={draft.test_date ?? ''}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                test_date: event.target.value || null,
              }))}
            className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-white"
          />
        </label>
        {draft.attempt_status === 'completed' && (
          <label className="text-xs text-zinc-400">
            Overall score{overallScale ? ` (${overallScale.name})` : ''}
            <input
              type="number"
              min={overallScale?.numeric_min}
              max={overallScale?.numeric_max}
              step={overallScale?.increment ?? 'any'}
              value={draft.raw_overall_score ?? ''}
              onChange={(event) => {
                const value = event.target.value;
                const numeric = Number(value);
                setDraft((current) => ({
                  ...current,
                  raw_overall_score: value,
                  overall_numeric_score:
                    Number.isFinite(numeric) ? numeric : null,
                }));
              }}
              className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-white"
            />
          </label>
        )}
      </div>

      {definition && draft.attempt_status === 'completed' && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {definition.components.map((component) => {
            const score = draft.scores.find(
              (candidate) =>
                candidate.assessment_component_id === component.id,
            ) as AssessmentScoreDraft | undefined;
            return (
              <label key={component.id} className="text-xs text-zinc-400">
                {component.name}
                <input
                  type="number"
                  value={score?.raw_score ?? ''}
                  onChange={(event) =>
                    updateComponent(component.id, event.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-white"
                />
              </label>
            );
          })}
        </div>
      )}

      {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
      <button
        type="button"
        disabled={!complete || saving}
        onClick={handleSave}
        className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus size={15} />
        {saving ? 'Saving…' : 'Save test'}
      </button>
    </section>
  );
}
