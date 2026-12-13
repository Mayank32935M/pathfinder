"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  BrainCircuit,
  CheckCircle2,
  Clock,
  Compass,
  Dna,
  Sparkles,
  Trash2,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest, resolveBackendAssetUrl } from "@/lib/api";
import { CareerRecord } from "@/types/career";

interface MySpaceData {
  profile: {
    current_class: string;
    stream: string;
    onboarding_completed: boolean;
  };
  saved_careers: (CareerRecord & { saved_note?: string; saved_at?: string })[];
  recent_history: {
    id: string;
    title: string;
    category: string;
    short_description: string;
    last_visited: string;
  }[];
  interest_profile: {
    exploratory_notice: string;
    assessment_completion: string;
    dimensions: { id: string; label: string; indication: string }[];
  } | null;
  completed_simulations?: {
    id: string;
    title: string;
    subtitle: string;
    workplace_title: string;
  }[];
  simulations_total?: number;
  futureme_portraits: {
    id: string;
    career_id: string;
    profession_name: string;
    setting_label: string;
    generated_image_url: string;
    saved: boolean;
  }[];
  futureme_total: number;
  suggested_next: {
    id: string;
    title: string;
    category: string;
    short_description: string;
  }[];
}

export default function MySpacePage() {
  const { user, loginDemo } = useAuth();
  const [data, setData] = useState<MySpaceData | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const loadSpace = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await apiRequest<MySpaceData>("/api/myspace");
      setData(res);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not load My Space."
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadSpace();
  }, [loadSpace]);

  const removeSavedCareer = async (careerId: string) => {
    try {
      await apiRequest(`/api/careers/${careerId}/save`, { method: "DELETE" });
      await loadSpace();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not remove career.");
    }
  };

  const deletePortrait = async (genId: string) => {
    try {
      await apiRequest(`/api/futureme/${genId}`, { method: "DELETE" });
      await loadSpace();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not delete portrait.");
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center space-y-5 shadow-sm">
          <Compass className="h-10 w-10 mx-auto text-amber-600" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-slate-950">
            My Exploration Space
          </h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Sign in or launch a Demo Student profile to view saved careers,
            your interest signals, and your FutureMe portraits.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => void loginDemo("class10_undecided")}
              className="rounded-2xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              Launch Demo Student
            </button>
            <Link
              href="/onboarding"
              className="rounded-2xl border border-stone-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 hover:bg-stone-50 no-underline"
            >
              Sign In / Register
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Student Banner */}
      <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700">
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            {user.name}&apos;s Exploration Space
          </div>
          <h1 className="section-heading font-bold text-slate-950">
            Your evolving career notebook
          </h1>
          <p className="text-sm text-slate-600">
            {data?.profile.current_class} · Stream:{" "}
            <strong>{data?.profile.stream || "Undecided"}</strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/onboarding"
            className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-stone-50 no-underline"
          >
            Edit Profile
          </Link>
          <Link
            href="/discover"
            className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 no-underline"
          >
            Continue Discovery
          </Link>
          <Link
            href="/career-dna"
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-bold text-indigo-900 hover:bg-indigo-100 no-underline"
          >
            <Dna className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            Career DNA
          </Link>
          <Link
            href="/careerverse"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400 no-underline"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            CareerVerse
          </Link>
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {errorMsg}
        </div>
      )}

      {loading || !data ? (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="h-64 rounded-3xl border border-stone-200 bg-white animate-pulse" />
          <div className="h-64 rounded-3xl border border-stone-200 bg-white animate-pulse" />
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-12 items-start">
          {/* Left Column: Saved Careers & History */}
          <div className="lg:col-span-7 space-y-8">
            <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bookmark className="h-5 w-5 text-teal-600" aria-hidden="true" />
                  <h2 className="font-display text-lg font-bold text-slate-950">
                    Saved Careers ({data.saved_careers.length})
                  </h2>
                </div>
                <Link
                  href="/explore"
                  className="text-xs font-bold text-indigo-700 hover:underline no-underline"
                >
                  Explore &amp; Compare →
                </Link>
              </div>

              {data.saved_careers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-6 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-800">
                    No saved careers yet
                  </p>
                  <p className="text-xs text-slate-600">
                    Bookmark interesting careers during AI Discovery or in the
                    Career Explorer to compare them here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {data.saved_careers.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-stone-200 bg-stone-50/50 p-4 flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <span className="text-[11px] font-bold text-slate-500">
                          {c.category}
                        </span>
                        <h3 className="font-display text-base font-bold text-slate-950">
                          <Link
                            href={`/careers/${c.id}`}
                            className="hover:text-indigo-700 no-underline text-slate-950"
                          >
                            {c.title}
                          </Link>
                        </h3>
                        <p className="text-xs text-slate-600">
                          {c.saved_note || c.short_description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void removeSavedCareer(c.id)}
                        aria-label={`Remove ${c.title}`}
                        className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-slate-600" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-slate-950">
                  Recently Explored Professions
                </h2>
              </div>
              {data.recent_history.length === 0 ? (
                <p className="text-xs text-slate-600">
                  Open any career detail page to build your exploration timeline.
                </p>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {data.recent_history.map((item) => (
                    <Link
                      key={item.id}
                      href={`/careers/${item.id}`}
                      className="rounded-2xl border border-stone-200 p-3.5 hover:border-indigo-300 hover:bg-stone-50 transition no-underline"
                    >
                      <span className="text-[11px] font-bold text-slate-500">
                        {item.category}
                      </span>
                      <p className="font-display text-sm font-bold text-slate-950">
                        {item.title}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Interest Profile, FutureMe Portraits, Suggested Next */}
          <div className="lg:col-span-5 space-y-8">
            <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BrainCircuit className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                  <h2 className="font-display text-lg font-bold text-slate-950">
                    Interest Profile
                  </h2>
                </div>
                <Link
                  href="/career-dna"
                  className="text-xs font-bold text-indigo-700 hover:underline no-underline"
                >
                  Visual Career DNA →
                </Link>
              </div>

              {data.interest_profile ? (
                <div className="space-y-2.5">
                  {data.interest_profile.dimensions.slice(0, 4).map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-stone-50 px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-slate-800">
                        {d.label}
                      </span>
                      <span className="rounded-full bg-white border border-stone-200 px-2.5 py-0.5 font-bold text-slate-700">
                        {d.indication}
                      </span>
                    </div>
                  ))}
                  <p className="text-[11px] text-slate-500 pt-1">
                    {data.interest_profile.exploratory_notice}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600">
                    Complete a quick AI chat &amp; 6-scenario check to build
                    your interest profile.
                  </p>
                  <Link
                    href="/discover"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white no-underline"
                  >
                    Start Discovery <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </section>

            <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-amber-500" aria-hidden="true" />
                  <h2 className="font-display text-lg font-bold text-slate-950">
                    CareerVerse Simulations (
                    {data.completed_simulations?.length || 0}/
                    {data.simulations_total || 5})
                  </h2>
                </div>
                <Link
                  href="/careerverse"
                  className="text-xs font-bold text-amber-800 hover:underline no-underline"
                >
                  Open CareerVerse →
                </Link>
              </div>

              {!data.completed_simulations ||
              data.completed_simulations.length === 0 ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600">
                    Step inside Aerospace, Neuroscience, Game Dev, Architecture,
                    or Forensics workplaces to experience real decisions.
                  </p>
                  <Link
                    href="/careerverse"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white no-underline"
                  >
                    Enter CareerVerse{" "}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {data.completed_simulations.map((sim) => (
                    <Link
                      key={sim.id}
                      href={`/careerverse/${sim.id}`}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5 hover:border-amber-400 no-underline"
                    >
                      <div>
                        <p className="font-display text-sm font-bold text-slate-950">
                          {sim.title}
                        </p>
                        <p className="text-[11px] text-slate-600">
                          {sim.workplace_title}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Done
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {data.futureme_total > 0 && (
              <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-amber-500" aria-hidden="true" />
                    <h2 className="font-display text-lg font-bold text-slate-950">
                      FutureMe Portraits ({data.futureme_total})
                    </h2>
                  </div>
                  <Link
                    href="/futureme"
                    className="text-xs font-bold text-amber-800 hover:underline no-underline"
                  >
                    Open Studio →
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {data.futureme_portraits.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-2xl border border-stone-200 p-2 space-y-2"
                    >
                      <div className="overflow-hidden rounded-xl aspect-[3/4] bg-stone-100">
                        <img
                          src={resolveBackendAssetUrl(p.generated_image_url)}
                          alt={p.profession_name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-1 px-1">
                        <span className="truncate text-xs font-bold text-slate-900">
                          {p.profession_name}
                        </span>
                        <button
                          type="button"
                          onClick={() => void deletePortrait(p.id)}
                          aria-label={`Delete ${p.profession_name} portrait`}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {data.suggested_next.length > 0 && (
              <section className="rounded-3xl border border-amber-200 bg-amber-50/70 p-6 space-y-3">
                <h2 className="font-display text-base font-bold text-slate-950">
                  Broaden your horizon — try next
                </h2>
                <div className="space-y-2">
                  {data.suggested_next.map((c) => (
                    <Link
                      key={c.id}
                      href={`/careers/${c.id}`}
                      className="block rounded-2xl border border-amber-200/80 bg-white p-3.5 hover:border-amber-400 no-underline"
                    >
                      <span className="text-[11px] font-bold text-amber-800">
                        {c.category}
                      </span>
                      <p className="font-display text-sm font-bold text-slate-950">
                        {c.title}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {c.short_description}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
