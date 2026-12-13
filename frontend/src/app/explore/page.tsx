"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Columns3,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { CareerRecord } from "@/types/career";

const STREAM_FILTERS = [
  "All",
  "Science (PCM)",
  "Science (PCB)",
  "Science (PCMB)",
  "Commerce",
  "Humanities / Arts",
];

const INTEREST_LABELS: Record<string, string> = {
  analytical: "Analytical Problem-Solving",
  tech_systems: "Tech & Systems",
  scientific_curiosity: "Scientific Curiosity",
  hands_on: "Hands-On Building",
  creative: "Creative Exploration",
  people_communication: "People & Communication",
  business_strategy: "Business & Strategy",
};

export default function ExploreCareersPage() {
  const { user, profile } = useAuth();
  const [careers, setCareers] = useState<CareerRecord[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStream, setSelectedStream] = useState("All");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const fetchCareers = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const params = new URLSearchParams();
      if (selectedCategory !== "All") params.set("category", selectedCategory);
      if (selectedStream !== "All") params.set("stream", selectedStream);
      if (query.trim()) params.set("q", query.trim());

      const res = await apiRequest<{
        categories: string[];
        careers: CareerRecord[];
      }>(`/api/careers?${params.toString()}`);
      setCategories(res.categories);
      setCareers(res.careers);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not load career library."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, selectedStream, query]);

  useEffect(() => {
    void fetchCareers();
  }, [fetchCareers]);

  const toggleSave = async (career: CareerRecord) => {
    if (!user) {
      setErrorMsg("Sign in or launch a Demo Student profile to save careers.");
      return;
    }
    try {
      if (career.is_saved) {
        await apiRequest(`/api/careers/${career.id}/save`, { method: "DELETE" });
      } else {
        await apiRequest(`/api/careers/${career.id}/save`, {
          method: "POST",
          body: JSON.stringify({ note: "" }),
        });
      }
      setCareers((prev) =>
        prev.map((c) =>
          c.id === career.id ? { ...c, is_saved: !c.is_saved } : c
        )
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not update saved state.");
    }
  };

  const toggleCompare = (careerId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(careerId)) return prev.filter((id) => id !== careerId);
      if (prev.length >= 3) return [...prev.slice(1), careerId];
      return [...prev, careerId];
    });
  };

  const comparedCareers = careers.filter((c) => compareIds.includes(c.id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="section-heading font-bold text-slate-950">
            Explore Careers Beyond the Familiar
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
            Every career card includes verified Indian academic pathways,
            subjects, and realistic trade-offs—without arbitrary percentage
            scores.
          </p>
        </div>
        {profile?.stream && profile.stream !== "Undecided" && (
          <button
            type="button"
            onClick={() => setSelectedStream(profile.stream)}
            className="rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-bold text-teal-900 hover:bg-teal-100 shrink-0 cursor-pointer"
          >
            Filter for my stream: {profile.stream}
          </button>
        )}
      </div>

      {/* Search & Filters */}
      <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs space-y-4">
        <search>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void fetchCareers();
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <label htmlFor="career-search" className="visually-hidden">
                Search careers, subjects, or interests
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="career-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by career, subject (Biology, Math), or interest..."
                className="pf-input pl-10"
              />
            </div>
            <div className="sm:w-64">
              <label htmlFor="stream-filter" className="visually-hidden">
                Filter by Class 11–12 stream
              </label>
              <select
                id="stream-filter"
                value={selectedStream}
                onChange={(e) => setSelectedStream(e.target.value)}
                className="pf-input"
              >
                {STREAM_FILTERS.map((s) => (
                  <option key={s} value={s}>
                    {s === "All" ? "All Academic Streams" : s}
                  </option>
                ))}
              </select>
            </div>
          </form>
        </search>

        <div className="flex flex-wrap gap-2">
          {["All", ...categories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                selectedCategory === cat
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-stone-300 bg-white text-slate-700 hover:bg-stone-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {errorMsg}
        </div>
      )}

      {/* Side-by-Side Comparison Panel */}
      {comparedCareers.length > 0 && (
        <section className="rounded-3xl border border-indigo-200 bg-indigo-50/60 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-display font-bold text-indigo-950">
              <Columns3 className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              <span>Comparing {comparedCareers.length} Careers</span>
            </div>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
            >
              Clear comparison
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {comparedCareers.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-indigo-200 bg-white p-4 space-y-2.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold text-indigo-700">
                      {c.category}
                    </span>
                    <h3 className="font-display text-sm font-bold text-slate-950">
                      {c.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleCompare(c.id)}
                    aria-label={`Remove ${c.title} from comparison`}
                    className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <p className="text-slate-600">
                  <strong className="text-slate-900">Streams:</strong>{" "}
                  {c.stream_compatibility.primary.join(", ")}
                </p>
                <p className="text-slate-600">
                  <strong className="text-slate-900">Key Exams:</strong>{" "}
                  {c.entrance_exams.slice(0, 2).join("; ")}
                </p>
                <p className="text-slate-600">
                  <strong className="text-slate-900">Trade-off:</strong>{" "}
                  {c.challenges_and_limitations}
                </p>
                <Link
                  href={`/careers/${c.id}`}
                  className="inline-flex items-center gap-1 font-bold text-indigo-700 hover:underline"
                >
                  Full Details <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Career Cards Grid */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-64 rounded-3xl border border-stone-200 bg-white/70 animate-pulse p-6"
            />
          ))}
        </div>
      ) : careers.length === 0 ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center space-y-2">
          <p className="font-display font-bold text-slate-900">
            No careers match those filters
          </p>
          <p className="text-sm text-slate-600">
            Try clearing your search term or switching back to &quot;All Academic
            Streams&quot;.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {careers.map((career) => {
            const isCompared = compareIds.includes(career.id);
            return (
              <article
                key={career.id}
                className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full bg-stone-100 px-3 py-1 text-[11px] font-bold text-slate-700">
                      {career.category}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleCompare(career.id)}
                        className={`rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                          isCompared
                            ? "border-indigo-600 bg-indigo-50 text-indigo-800"
                            : "border-stone-200 text-slate-600 hover:bg-stone-50"
                        }`}
                      >
                        {isCompared ? "Comparing" : "+ Compare"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleSave(career)}
                        aria-label={
                          career.is_saved
                            ? `Remove ${career.title} from saved`
                            : `Save ${career.title}`
                        }
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-stone-100 hover:text-teal-700 cursor-pointer"
                      >
                        {career.is_saved ? (
                          <BookmarkCheck className="h-4 w-4 text-teal-600" aria-hidden="true" />
                        ) : (
                          <Bookmark className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-950">
                      {career.title}
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                      {career.short_description}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {career.interest_tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-amber-50 border border-amber-200/70 px-2 py-0.5 text-[11px] font-medium text-amber-950"
                      >
                        {INTEREST_LABELS[tag] || tag}
                      </span>
                    ))}
                  </div>

                  <div className="rounded-xl bg-stone-50 p-3 text-xs text-slate-600 space-y-1">
                    <p>
                      <strong className="text-slate-900">Typical entry:</strong>{" "}
                      {career.stream_compatibility.primary.join(", ")}
                    </p>
                    <p>
                      <strong className="text-slate-900">What they do:</strong>{" "}
                      {career.day_to_day[0]}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between gap-2">
                  <Link
                    href={`/careers/${career.id}`}
                    className="inline-flex items-center gap-1 text-sm font-bold text-slate-950 hover:text-indigo-700 no-underline"
                  >
                    <span>Explore Pathway</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/careerverse"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline no-underline"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                    CareerVerse
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
