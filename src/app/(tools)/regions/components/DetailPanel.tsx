'use client';

import Link from 'next/link';
import {
  ExternalLink,
  GraduationCap,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { FullUniversityPin } from '@/types/university';

type Props = {
  university: FullUniversityPin;
  onClose: () => void;
};

export default function DetailPanel({ university, onClose }: Props) {
  const matchableCount = university.programs.filter(
    (program) => program.catalog_status === 'verified_matchable',
  ).length;

  return (
    <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-xl overflow-y-auto border-l border-white/10 bg-[#0a0a10]/95 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
      <button
        type="button"
        onClick={onClose}
        aria-label="Close university details"
        className="absolute right-5 top-5 rounded-full border border-white/10 p-2 text-zinc-400 transition hover:bg-white/10 hover:text-white"
      >
        <X size={18} />
      </button>

      <div className="pr-12">
        <div className="flex items-center gap-2 text-sm text-zinc-400">
          <MapPin size={15} />
          {university.city}, {university.country}
        </div>
        <h2 className="mt-3 text-3xl font-semibold text-white">
          {university.canonical_name}
        </h2>
        <div className="mt-4 flex items-center gap-2 text-xs text-emerald-300">
          <ShieldCheck size={15} />
          Identity verified from official evidence
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <div className="text-2xl font-semibold text-white">
            {university.programs.length}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            sourced Bachelor programs
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <div className="text-2xl font-semibold text-white">
            {matchableCount}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            requirements-complete
          </div>
        </div>
      </div>

      <section className="mt-8">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <GraduationCap size={17} className="text-violet-300" />
          Verified programs
        </h3>
        <div className="mt-4 space-y-3">
          {university.programs.map((program) => (
            <div
              key={program.id}
              className="rounded-2xl border border-white/10 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-medium text-white">{program.title}</div>
                  <div className="mt-1 text-xs text-zinc-500">
                    {program.teaching_languages.join(', ')}
                    {program.duration_months
                      ? ` · ${program.duration_months} months`
                      : ''}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                    program.catalog_status === 'verified_matchable'
                      ? 'bg-emerald-500/15 text-emerald-200'
                      : 'bg-amber-500/15 text-amber-200'
                  }`}
                >
                  {program.catalog_status === 'verified_matchable'
                    ? 'Matchable'
                    : 'Discovery'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <Link
          href={`/discover/university/${university.id}`}
          className="rounded-full bg-white px-5 py-3 text-center text-sm font-semibold text-black transition hover:bg-zinc-200"
        >
          View verified details
        </Link>
        <a
          href={university.official_website_url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 px-5 py-3 text-sm text-white transition hover:bg-white/10"
        >
          Official website
          <ExternalLink size={15} />
        </a>
      </div>
    </aside>
  );
}
