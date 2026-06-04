"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useOnboardingStore } from "@/store/useOnboardingStore";
import GlobalHeader from "@/components/GlobalHeader";

export default function MotivationalLetterPage() {
  const profile = useOnboardingStore();
  const router = useRouter();

  useEffect(() => {
    const isOnboarded = !!profile.degree_level && !!profile.citizenship;
    if (!isOnboarded) {
      router.push("/");
    }
  }, [profile.degree_level, profile.citizenship, router]);

  return (
    <div className="min-h-screen bg-black text-white pt-32 px-6 max-w-6xl mx-auto">
      <GlobalHeader />
      <h1 className="text-5xl font-bold tracking-tighter mb-4">Motivational Letter Review</h1>
      <p className="text-gray-400">AI-powered analysis of your application essays.</p>
    </div>
  );
}
