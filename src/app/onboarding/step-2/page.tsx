'use client';

import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { loadApplicantQualificationProfile } from '@/app/actions/qualificationActions';
import { AssessmentAttemptForm } from '@/components/onboarding/AssessmentAttemptForm';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import type { Proficiency, SpokenLanguage } from '@/types/university';

const proficiencies: Proficiency[] = [
  'Native',
  'Fluent/C1+',
  'Intermediate/B1',
  'Basic',
];

export default function OnboardingStep2() {
  const router = useRouter();
  const languages = useOnboardingStore((state) => state.languages);
  const setLanguages = useOnboardingStore((state) => state.setLanguages);
  const attempts = useOnboardingStore((state) => state.assessment_attempts);
  const setAttempts = useOnboardingStore(
    (state) => state.setAssessmentAttempts,
  );
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadApplicantQualificationProfile().then((result) => {
      if (!active) return;
      if (result.success) {
        setAttempts(result.data.assessments);
      } else {
        setLoadError(result.error);
      }
    });
    return () => {
      active = false;
    };
  }, [setAttempts]);

  function updateLanguage(
    index: number,
    field: keyof SpokenLanguage,
    value: string,
  ) {
    setLanguages(
      languages.map((language, currentIndex) =>
        currentIndex === index
          ? { ...language, [field]: value } as SpokenLanguage
          : language,
      ),
    );
  }

  const complete =
    languages.length > 0
    && languages.every((language) => language.language.trim() !== '');

  return (
    <motion.main
      exit={{ opacity: 0, y: -10 }}
      className="min-h-screen bg-[#0A0A0A] px-6 pb-32 pt-24 text-zinc-400"
    >
      <div className="pointer-events-none fixed left-1/2 top-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#7C3AED]/10 blur-[120px]" />

      <div className="relative z-10 mx-auto max-w-3xl">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-white md:text-5xl">
            Languages and verified tests
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-zinc-500">
            Tell us what you speak. Test scores stay on their official
            scales—UniOS never converts them into a GPA.
          </p>
        </header>

        <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
          <h2 className="font-medium text-white">Languages spoken</h2>
          <div className="mt-4 space-y-3">
            {languages.map((language, index) => (
              <div
                key={`${index}-${language.language}`}
                className="grid gap-3 rounded-xl bg-black/20 p-3 sm:grid-cols-[1fr_1fr_auto]"
              >
                <label className="text-xs text-zinc-400">
                  Language
                  <input
                    value={language.language}
                    onChange={(event) =>
                      updateLanguage(index, 'language', event.target.value)}
                    placeholder="Exact language name"
                    className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-white"
                  />
                </label>
                <label className="text-xs text-zinc-400">
                  Proficiency
                  <select
                    value={language.proficiency}
                    onChange={(event) =>
                      updateLanguage(
                        index,
                        'proficiency',
                        event.target.value,
                      )}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#121212] px-3 py-2.5 text-sm text-white"
                  >
                    {proficiencies.map((proficiency) => (
                      <option key={proficiency} value={proficiency}>
                        {proficiency}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  aria-label="Remove language"
                  onClick={() =>
                    setLanguages(
                      languages.filter(
                        (_candidate, currentIndex) => currentIndex !== index,
                      ),
                    )}
                  className="self-end rounded-full p-3 text-zinc-500 hover:bg-red-500/10 hover:text-red-300"
                >
                  <X size={18} />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              setLanguages([
                ...languages,
                { language: '', proficiency: 'Basic' },
              ])}
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-white"
          >
            <Plus size={15} />
            Add language
          </button>
        </section>

        <div className="mt-6">
          {loadError && (
            <p className="mb-3 text-sm text-red-300">{loadError}</p>
          )}
          <AssessmentAttemptForm
            category="language"
            attempts={attempts}
            onChange={setAttempts}
          />
        </div>

        <div className="mt-8 flex justify-end">
          <button
            type="button"
            disabled={!complete}
            onClick={() => router.push('/onboarding/step-3')}
            className="rounded-full bg-white px-7 py-3 text-sm font-semibold text-black transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-30"
          >
            Continue
          </button>
        </div>
      </div>
    </motion.main>
  );
}
