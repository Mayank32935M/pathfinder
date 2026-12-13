"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Dna,
  GraduationCap,
  Play,
  RotateCcw,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import {
  getThemeStyles,
  WorkplaceSvgIllustration,
} from "@/components/WorkplaceBackdrop";

interface SimulationOption {
  id: string;
  label: string;
  badge: string;
  explanation: string;
  trade_off: string;
}

interface SimulationScenario {
  id: string;
  step_label: string;
  situation: string;
  question: string;
  options: SimulationOption[];
}

interface SimulationDetail {
  id: string;
  career_id: string;
  title: string;
  subtitle: string;
  theme: string;
  duration_estimate: string;
  profession_intro: string;
  workplace_title: string;
  workplace_description: string;
  workplace_telemetry: { label: string; value: string }[];
  reality_scope_notice: string;
  scenarios: SimulationScenario[];
  learning_summary: string;
  daily_responsibilities: string[];
  academic_subjects: string[];
  required_skills: string[];
  educational_pathway: string;
}

export default function CareerVerseSimulationPage() {
  const params = useParams<{ id: string }>();
  const simId = params?.id;
  const { user } = useAuth();

  const [sim, setSim] = useState<SimulationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // Stage: -1 = Workplace Briefing, 0..2 = Scenarios, 3 = Learning Summary
  const [stage, setStage] = useState<number>(-1);
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [savingProgress, setSavingProgress] = useState(false);

  useEffect(() => {
    if (!simId) return;
    setLoading(true);
    void apiRequest<{ simulation: SimulationDetail }>(
      `/api/careerverse/simulations/${simId}`
    )
      .then((res) => setSim(res.simulation))
      .catch((err) =>
        setErrorMsg(
          err instanceof Error ? err.message : "Could not load simulation."
        )
      )
      .finally(() => setLoading(false));
  }, [simId]);

  const persistProgress = async (
    nextChoices: Record<string, string>,
    completed: boolean
  ) => {
    if (!user || !sim) return;
    setSavingProgress(true);
    try {
      await apiRequest(`/api/careerverse/simulations/${sim.id}/progress`, {
        method: "POST",
        body: JSON.stringify({ choices: nextChoices, completed }),
      });
    } catch {
      // keep client state uninterrupted
    } finally {
      setSavingProgress(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-96 rounded-3xl border border-stone-200 bg-white animate-pulse" />
      </div>
    );
  }

  if (!sim) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 space-y-4">
        <p className="text-red-700 font-semibold">
          {errorMsg || "Simulation not found."}
        </p>
        <Link
          href="/careerverse"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to CareerVerse
        </Link>
      </div>
    );
  }

  const theme = getThemeStyles(sim.theme);
  const totalScenarios = sim.scenarios.length;
  const activeScenario =
    stage >= 0 && stage < totalScenarios ? sim.scenarios[stage] : null;
  const selectedOptionId = activeScenario ? choices[activeScenario.id] : "";
  const selectedOption = activeScenario?.options.find(
    (o) => o.id === selectedOptionId
  );

  const handleSelectOption = (scenarioId: string, optionId: string) => {
    const nextChoices = { ...choices, [scenarioId]: optionId };
    setChoices(nextChoices);
    void persistProgress(nextChoices, false);
  };

  const handleNext = () => {
    if (stage < totalScenarios - 1) {
      setStage(stage + 1);
    } else {
      setStage(totalScenarios);
      void persistProgress(choices, true);
    }
  };

  const handleRestart = () => {
    setChoices({});
    setStage(-1);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/careerverse"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-950 no-underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All CareerVerse Workplaces
        </Link>

        {/* Step Progress Indicator */}
        <nav aria-label="Simulation progress" className="flex items-center gap-1.5">
          {["Briefing", "Scenario 1", "Scenario 2", "Scenario 3", "Summary"].map(
            (label, idx) => {
              const stepNum = idx - 1;
              const isCurrent = stage === stepNum;
              const isDone = stage > stepNum;
              return (
                <span
                  key={label}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    isCurrent
                      ? "bg-slate-900 text-white"
                      : isDone
                        ? "bg-teal-100 text-teal-900"
                        : "bg-stone-200/80 text-slate-600"
                  }`}
                >
                  {label}
                </span>
              );
            }
          )}
        </nav>
      </div>

      {/* Immersive Workplace Header */}
      <section
        className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${theme.gradient} p-6 sm:p-10 text-white shadow-md`}
      >
        <div className="absolute inset-0 pointer-events-none">
          <WorkplaceSvgIllustration theme={sim.theme} />
        </div>

        <div className="relative space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${theme.pill}`}
              >
                <span
                  className="h-2 w-2 rounded-full bg-current telemetry-pulse"
                  aria-hidden="true"
                />
                {sim.workplace_title}
              </span>
              <h1 className="section-heading font-bold text-white">
                {sim.title} — {sim.subtitle}
              </h1>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {sim.workplace_telemetry.map((t) => (
              <div
                key={t.label}
                className={`rounded-2xl border bg-black/25 backdrop-blur-xs p-3.5 ${theme.ring}`}
              >
                <p className="text-[11px] uppercase tracking-wider text-slate-300">
                  {t.label}
                </p>
                <p className={`font-display text-sm font-bold mt-0.5 ${theme.accent}`}>
                  {t.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Main Stage Card */}
      {stage === -1 && (
        <section className="careerverse-enter rounded-3xl border border-stone-200 bg-white p-6 sm:p-10 shadow-sm space-y-6">
          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold text-slate-950">
              Welcome to your simulated workplace
            </h2>
            <p className="text-base text-slate-700 leading-relaxed">
              {sim.profession_intro}
            </p>
            <p className="text-sm text-slate-600 leading-relaxed rounded-2xl bg-stone-50 border border-stone-200 p-4">
              <strong className="text-slate-900">Your Setting:</strong>{" "}
              {sim.workplace_description}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950">
            <AlertCircle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{sim.reality_scope_notice}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-stone-200">
            <p className="text-xs text-slate-500">
              {totalScenarios} realistic decision scenarios · ~
              {sim.duration_estimate}
            </p>
            <button
              type="button"
              onClick={() => setStage(0)}
              className={`inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold shadow-sm cursor-pointer ${theme.button}`}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Begin Scenario 1</span>
            </button>
          </div>
        </section>
      )}

      {activeScenario && (
        <section
          key={activeScenario.id}
          className="careerverse-enter rounded-3xl border border-stone-200 bg-white p-6 sm:p-10 shadow-sm space-y-6"
        >
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
              {activeScenario.step_label}
            </span>
            <p className="text-base sm:text-lg text-slate-800 leading-relaxed">
              {activeScenario.situation}
            </p>
            <h2 className="font-display text-lg font-bold text-slate-950 pt-2">
              {activeScenario.question}
            </h2>
          </div>

          <fieldset className="space-y-3">
            <legend className="visually-hidden">
              {activeScenario.question}
            </legend>
            {activeScenario.options.map((opt) => {
              const isSelected = selectedOptionId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectOption(activeScenario.id, opt.id)}
                  className={`w-full text-left rounded-2xl border p-4 sm:p-5 transition cursor-pointer ${
                    isSelected
                      ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                      : "border-stone-200 bg-stone-50/70 text-slate-800 hover:border-slate-400 hover:bg-white"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold uppercase ${
                        isSelected
                          ? "bg-amber-400 text-slate-950"
                          : "bg-white border border-stone-300 text-slate-700"
                      }`}
                    >
                      {opt.id}
                    </span>
                    <span className="text-sm sm:text-base font-medium leading-snug">
                      {opt.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </fieldset>

          {/* Explanation Reveal */}
          {selectedOption && (
            <div
              role="status"
              className="careerverse-enter rounded-2xl border border-teal-200 bg-teal-50/80 p-5 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-900">
                  <CheckCircle2 className="h-4 w-4 text-teal-600" aria-hidden="true" />
                  {selectedOption.badge}
                </span>
                <span className="text-[11px] font-semibold text-teal-800">
                  You can also click another option above to compare trade-offs
                </span>
              </div>
              <p className="text-sm text-slate-800 leading-relaxed">
                {selectedOption.explanation}
              </p>
              <p className="text-xs text-slate-600">
                <strong className="text-slate-900">Real-World Trade-Off:</strong>{" "}
                {selectedOption.trade_off}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-stone-200">
            <button
              type="button"
              onClick={() => setStage(stage - 1)}
              className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-stone-50 cursor-pointer"
            >
              ← Back
            </button>

            <button
              type="button"
              disabled={!selectedOption}
              onClick={handleNext}
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-6 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              <span>
                {stage < totalScenarios - 1
                  ? `Continue to Scenario ${stage + 2}`
                  : "Complete & View Summary"}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* Final Learning Summary */}
      {stage >= totalScenarios && (
        <section className="careerverse-enter space-y-6">
          <div className="rounded-3xl border border-teal-200 bg-white p-6 sm:p-10 shadow-sm space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-5">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Simulation Complete {savingProgress ? "(Saving...)" : ""}
                </span>
                <h2 className="font-display text-2xl font-bold text-slate-950">
                  What working as a {sim.title} actually takes
                </h2>
              </div>
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-stone-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Replay Choices
              </button>
            </div>

            <p className="text-base text-slate-800 leading-relaxed rounded-2xl bg-stone-50 border border-stone-200 p-5">
              {sim.learning_summary}
            </p>

            {/* Your Decisions Recap */}
            <div className="space-y-2.5">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500">
                Decisions You Explored
              </h3>
              <div className="grid gap-3 md:grid-cols-3">
                {sim.scenarios.map((sc) => {
                  const chosen = sc.options.find((o) => o.id === choices[sc.id]);
                  return (
                    <div
                      key={sc.id}
                      className="rounded-2xl border border-stone-200 p-4 space-y-1.5 text-xs"
                    >
                      <span className="font-bold text-indigo-700">
                        {sc.step_label}
                      </span>
                      <p className="font-semibold text-slate-900">
                        {chosen?.badge || "Explored"}
                      </p>
                      <p className="text-slate-600 line-clamp-3">
                        {chosen?.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Responsibilities, Subjects, Skills, Pathway */}
            <div className="grid gap-6 md:grid-cols-2 pt-2">
              <div className="rounded-2xl border border-stone-200 p-5 space-y-3">
                <div className="flex items-center gap-2 font-display font-bold text-slate-950">
                  <Compass className="h-4 w-4 text-amber-600" aria-hidden="true" />
                  Actual Daily Responsibilities
                </div>
                <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
                  {sim.daily_responsibilities.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-stone-200 p-5 space-y-3">
                <div className="flex items-center gap-2 font-display font-bold text-slate-950">
                  <BookOpen className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  Academic Subjects &amp; Skills
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-500 mb-1.5">
                    Relevant School Subjects
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {sim.academic_subjects.map((s) => (
                      <span
                        key={s}
                        className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-900"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-500 mb-1.5">
                    Key Skills Developed Over Time
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {sim.required_skills.map((sk) => (
                      <span
                        key={sk}
                        className="rounded-md bg-stone-100 px-2.5 py-1 text-xs font-semibold text-slate-800"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5 space-y-2">
              <div className="flex items-center gap-2 font-display font-bold text-indigo-950">
                <GraduationCap className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                Verified Indian Educational Pathway
              </div>
              <p className="text-sm text-indigo-950/90">
                {sim.educational_pathway}
              </p>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-950">
              {sim.reality_scope_notice}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Link
                href={`/careers/${sim.career_id}`}
                className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-xs font-bold text-white hover:bg-slate-800 no-underline"
              >
                <span>Open Full {sim.title} Career Guide</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/career-dna"
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-stone-300 bg-white px-4 py-3 text-xs font-bold text-slate-800 hover:bg-stone-50 no-underline"
                >
                  <Dna className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  <span>Check Career DNA</span>
                </Link>
                <Link
                  href="/careerverse"
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-stone-300 bg-white px-4 py-3 text-xs font-bold text-slate-800 hover:bg-stone-50 no-underline"
                >
                  Try Another Workplace
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
