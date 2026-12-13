"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRight,
  BrainCircuit,
  Compass,
  Dna,
  GitBranch,
  GraduationCap,
  Layers,
  Network,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function HomePage() {
  const { user, profile, loginDemo } = useAuth();
  const router = useRouter();
  const [demoLoading, setDemoLoading] = useState(false);

  const handleQuickDemo = async () => {
    setDemoLoading(true);
    try {
      await loginDemo("class10_undecided");
      router.push("/discover");
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-stone-200 bg-white p-8 sm:p-12 lg:p-16 shadow-sm">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-100/70 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-teal-100/60 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-amber-900">
              <Compass className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              Class 9–12 Career Discovery · India
            </div>

            <h1 className="hero-heading font-bold text-slate-950">
              Discover before you decide.
            </h1>

            <p className="max-w-2xl text-base sm:text-lg text-slate-600 leading-relaxed">
              Career choices shouldn&apos;t be limited to three familiar labels.
              Explore your{" "}
              <strong className="text-slate-900 font-semibold">Career DNA</strong>,
              step into interactive workplace challenges inside{" "}
              <strong className="text-slate-900 font-semibold">CareerVerse</strong>,
              map connections in{" "}
              <strong className="text-slate-900 font-semibold">Career Constellation</strong>,
              and inspect verified Indian academic pathways.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {user ? (
                <Link
                  href={profile?.onboarding_completed ? "/discover" : "/onboarding"}
                  className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
                >
                  <span>
                    {profile?.onboarding_completed
                      ? "Continue Discovery"
                      : "Complete Profile"}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  href="/onboarding"
                  className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>Start Student Onboarding</span>
                </Link>
              )}

              <Link
                href="/careerverse"
                className="inline-flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-sm font-semibold text-amber-950 hover:bg-amber-100"
              >
                <Sparkles className="h-4 w-4 text-amber-600" aria-hidden="true" />
                <span>Enter CareerVerse</span>
              </Link>

              {!user && (
                <button
                  type="button"
                  onClick={handleQuickDemo}
                  disabled={demoLoading}
                  className="inline-flex items-center gap-2 rounded-2xl border border-stone-300 bg-white px-5 py-3.5 text-sm font-semibold text-slate-800 hover:bg-stone-50 disabled:opacity-60 cursor-pointer"
                >
                  <span>
                    {demoLoading ? "Launching Demo..." : "Instant Demo Student"}
                  </span>
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-stone-200 bg-stone-50/90 p-6 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                What makes PATHFINDER different
              </p>
              <ul className="space-y-3.5 text-sm text-slate-700">
                <li className="flex gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                    <BrainCircuit className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <strong className="text-slate-900">Conversational + Structured AI:</strong>{" "}
                    Separates what you&apos;ve been told to aim for from what genuinely sparks your curiosity.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-700">
                    <GraduationCap className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <strong className="text-slate-900">Verified Indian Pathways:</strong>{" "}
                    Grounded career records with real degrees, CUET/JEE/NEET/NID/CLAT routes, and Reality Checks.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <strong className="text-slate-900">CareerVerse Simulations:</strong>{" "}
                    Make real decisions inside Aerospace, Neuroscience, Game Dev, Architecture, and Forensic workplaces.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Four Core Capabilities */}
      <section className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="section-heading font-bold text-slate-950">
              Four ways to explore your future
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Move at your own pace—no forced career labels or fake match percentages.
            </p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/careerverse"
            className="group rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md no-underline"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500 text-white">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-slate-950">
              CareerVerse
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Experience 5 realistic workplace simulations with decision trade-offs and learning summaries.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-amber-800">
              Enter Workplace <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>

          <Link
            href="/career-dna"
            className="group rounded-2xl border border-stone-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md no-underline"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Dna className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-slate-950">
              Career DNA
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Visualize your 6 exploratory interest dimensions in an interactive web and strand chart.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-indigo-700">
              View My DNA <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>

          <Link
            href="/constellation"
            className="group rounded-2xl border border-stone-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md no-underline"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Network className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-slate-950">
              Career Constellation
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Explore the interactive network linking school subjects, skills, degrees, and 24 careers.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-teal-700">
              Explore Graph <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>

          <Link
            href="/stream-advisor"
            className="group rounded-2xl border border-stone-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md no-underline"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
              <GitBranch className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-slate-950">
              Stream Advisor
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Compare PCM, PCB, PCMB, Commerce &amp; Humanities trade-offs without marks-based pressure.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-slate-900">
              Compare Streams <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <BrainCircuit className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-sm font-bold text-slate-950">
                Interactive Assessment &amp; Verified Career Library
              </p>
              <p className="text-xs text-slate-600">
                Complete Discovery to personalize your Career DNA, or browse all 24 verified Indian career guides.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/discover"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 no-underline"
            >
              Start Discovery
            </Link>
            <Link
              href="/explore"
              className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-stone-50 no-underline"
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              Browse 24 Careers
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
