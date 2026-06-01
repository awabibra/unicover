"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";

const steps = [
  {
    id: 0,
    question: "Where is your focus?",
    choices: ["Europe", "United Kingdom", "Middle East"],
  },
  {
    id: 1,
    question: "What defines your ideal campus?",
    choices: [
      "Deep in the city",
      "A secluded, traditional campus",
      "A high-tech research hub",
    ],
  },
  {
    id: 2,
    question: "Let's talk reality. What is the tuition ceiling?",
    choices: [
      "Under €5k / year",
      "Under €15k / year",
      "Money is not the primary barrier",
    ],
  },
];

const springTransition = { type: "spring" as const, stiffness: 100, damping: 20 };

export default function OnboardingEngine({ onClose }: { onClose?: () => void }) {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});

  const mapVibe = (choice: string) => {
    if (choice === "Deep in the city") return "Urban";
    if (choice === "A secluded, traditional campus") return "Traditional";
    if (choice === "A high-tech research hub") return "Tech Hub";
    return "All";
  };

  const mapTuition = (choice: string) => {
    if (choice === "Under €5k / year") return "< €5k";
    if (choice === "Under €15k / year") return "< €15k";
    if (choice === "Money is not the primary barrier") return "No Limit";
    return "All";
  };

  const handleChoiceClick = (choice: string) => {
    if (selectedChoice) return; // Prevent multiple clicks

    setSelectedChoice(choice);
    setAnswers((prev) => ({ ...prev, [currentStep]: choice }));

    // Auto-advance after delay
    setTimeout(() => {
      if (currentStep < steps.length - 1) {
        setCurrentStep((prev) => prev + 1);
        setSelectedChoice(null);
      } else {
        // Final step complete - construct query string and navigate
        const finalAnswers = { ...answers, [currentStep]: choice };
        const region = finalAnswers[0] || "All";
        const vibe = mapVibe(finalAnswers[1] || "");
        const tuition = mapTuition(finalAnswers[2] || "");

        const params = new URLSearchParams();
        params.set("region", region);
        params.set("vibe", vibe);
        params.set("tuition", tuition);

        router.push(`/discover/results?${params.toString()}`);
      }
    }, 400);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, filter: "blur(10px)" }}
      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
      exit={{ opacity: 0, scale: 1.05, filter: "blur(10px)" }}
      transition={{ type: "spring", stiffness: 100, damping: 20 }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#08070B]/80 backdrop-blur-2xl"
    >
      {/* Progress Indicator */}
      <div className="absolute top-12 left-1/2 -translate-x-1/2 flex items-center gap-4">
        <div className="text-white/40 font-medium tracking-widest text-sm uppercase">
          Step {Math.min(currentStep + 1, steps.length)} / {steps.length}
        </div>
      </div>

      <div className="relative w-full max-w-3xl px-6 flex flex-col items-center">
        <AnimatePresence mode="wait">
          {currentStep < steps.length && (
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -40 }}
              transition={springTransition}
              className="flex flex-col items-center w-full"
            >
              {/* Question */}
              <h2 className="text-4xl md:text-5xl font-medium tracking-tighter text-white mb-16 text-center leading-tight">
                {steps[currentStep].question}
              </h2>

              {/* Choices */}
              <div className="flex flex-col gap-3 w-full max-w-lg">
                {steps[currentStep].choices.map((choice) => {
                  const isSelected = selectedChoice === choice;
                  return (
                    <button
                      key={choice}
                      onClick={() => handleChoiceClick(choice)}
                      disabled={selectedChoice !== null}
                      className={`
                        relative w-full flex items-center justify-between px-6 py-4 rounded-2xl border transition-all duration-300
                        ${
                          isSelected
                            ? "bg-white/10 border-indigo-500/50 shadow-[0_0_20px_rgba(99,102,241,0.2)]"
                            : "bg-white/[0.02] border-white/10 hover:bg-white/5 hover:border-white/20"
                        }
                      `}
                    >
                      <span
                        className={`text-[17px] font-medium tracking-tight ${
                          isSelected ? "text-white" : "text-white/70"
                        }`}
                      >
                        {choice}
                      </span>
                      {isSelected && (
                        <motion.div
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={springTransition}
                        >
                          <Check className="w-5 h-5 text-indigo-400" />
                        </motion.div>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {currentStep >= steps.length && (
            <motion.div
              key="complete"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={springTransition}
              className="text-center"
            >
              <div className="w-16 h-16 rounded-full bg-indigo-500/20 flex items-center justify-center mx-auto mb-6">
                <Check className="w-8 h-8 text-indigo-400" />
              </div>
              <h2 className="text-3xl font-medium tracking-tighter text-white mb-4">
                Profile Built.
              </h2>
              <p className="text-white/50 tracking-tight">
                We're spinning up the engine with your parameters...
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
