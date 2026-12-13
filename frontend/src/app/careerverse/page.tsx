"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  Dna,
  Network,
  Play,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import {
  getThemeStyles,
  WorkplaceSvgIllustration,
} from "@/components/WorkplaceBackdrop";

interface SimulationSummary {
  id: string;
  career_id: string;
  title: string;
  subtitle: string;
  theme: string;
  duration_estimate: string;
  profession_intro: string;
  workplace_title: string;
  scenario_count: number;
  academic_subjects: string[];
  completed: boolean;
  choices_count: number;
}

export default function CareerVerseHubPage() {
  const { user, loginDemo } = useAuth();
  const [simulations, setSimulations] = useState<SimulationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const loadSimulations = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await apiRequest<{ simulations: SimulationSummary[] }>(
        "/api/careerverse/simulations"
      );
      setSimulations(res.simulations);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not load CareerVerse simulations."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSimulations();
  }, [loadSimulations, user]);

  const completedCount = simulations.filter((s) => s.completed).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      {/* Immersive Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-stone-200 bg-slate-950 p-8 sm:p-12 text-white shadow-sm">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-indigo-600/30 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-amber-500/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-200">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              CareerVerse · Interactive Workplace Simulations
            </div>
            <h1 className="hero-heading font-bold text-white">
              Experience the decisions behind the job title
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Step into five interactive workplace scenarios—from wind-tunnel
              flutter reviews and EEG brain labs to monsoon-resilient architecture
              and cyber forensics. No external AI fees, 100% grounded in real
              professional trade-offs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {!user && (
              <button
                type="button"
                onClick={() => void loginDemo("class10_undecided")}
                className="rounded-2xl bg-amber-500 px-5 py-3 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                Save Progress as Demo Student
              </button>
            )}
            <Link
              href="/career-dna"
              className="inline-flex items-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-xs font-bold text-white hover:bg-white/20 no-underline"
            >
              <Dna className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>Career DNA</span>
            </Link>
            <Link
              href="/constellation"
              className="inline-flex items-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-xs font-bold text-white hover:bg-white/20 no-underline"
            >
              <Network className="h-4 w-4 text-teal-300" aria-hidden="true" />
              <span>Career Constellation</span>
            </Link>
          </div>
        </div>

        {user && (
          <div className="relative mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
            <span>
              Your simulation progress:{" "}
              <strong className="text-white">
                {completedCount} of {simulations.length} workplaces explored
              </strong>
            </span>
            <Link
              href="/my-space"
              className="font-bold text-amber-300 hover:underline no-underline"
            >
              View in My Space →
            </Link>
          </div>
        )}
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {errorMsg}
        </div>
      )}

      {/* Simulations Grid */}
      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-80 rounded-3xl border border-stone-200 bg-white animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {simulations.map((sim) => {
            const theme = getThemeStyles(sim.theme);
            return (
              <article
                key={sim.id}
                className="flex flex-col justify-between overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                {/* Distinctive Visual Workplace Header */}
                <div
                  className={`relative h-44 bg-gradient-to-br ${theme.gradient} p-5 text-white overflow-hidden`}
                >
                  <div className="absolute inset-0 pointer-events-none">
                    <WorkplaceSvgIllustration theme={sim.theme} />
                  </div>
                  <div className="relative flex h-full flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${theme.pill}`}
                      >
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {sim.duration_estimate} · {sim.scenario_count} scenarios
                      </span>
                      {sim.completed && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[11px] font-bold text-slate-950">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Completed
                        </span>
                      )}
                    </div>
                    <div>
                      <p className={`text-[11px] font-bold uppercase tracking-wider ${theme.accent}`}>
                        {sim.workplace_title}
                      </p>
                      <h2 className="font-display text-xl font-bold text-white mt-0.5">
                        {sim.title}
                      </h2>
                    </div>
                  </div>
                </div>

                {/* Body */}
                <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                  <div className="space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {sim.subtitle}
                    </p>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {sim.profession_intro}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {sim.academic_subjects.slice(0, 3).map((subj) => (
                        <span
                          key={subj}
                          className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                        >
                          {subj.split("(")[0].trim()}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-3">
                    <Link
                      href={`/careerverse/${sim.id}`}
                      className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 no-underline"
                    >
                      <Play className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                      <span>
                        {sim.completed
                          ? "Replay Simulation"
                          : "Enter Workplace"}
                      </span>
                    </Link>

                    <Link
                      href={`/careers/${sim.career_id}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:underline no-underline"
                    >
                      Pathway <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
