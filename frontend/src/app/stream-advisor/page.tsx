"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, GitBranch, Info, Sparkles } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { StreamAdvisorItem } from "@/types/career";

const CURIOSITY_TOGGLES = [
  { id: "math", label: "Mathematics & Logic", boosts: ["Science (PCM)", "Science (PCMB)", "Commerce"] },
  { id: "bio", label: "Biology & Human Health", boosts: ["Science (PCB)", "Science (PCMB)"] },
  { id: "tech", label: "Coding, AI & Building Systems", boosts: ["Science (PCM)", "Science (PCMB)", "Commerce"] },
  { id: "business", label: "Markets, Money & Strategy", boosts: ["Commerce", "Humanities / Arts"] },
  { id: "people", label: "Psychology, Law & Society", boosts: ["Humanities / Arts", "Commerce"] },
  { id: "design", label: "Design, Film & Visual Arts", boosts: ["Humanities / Arts", "Science (PCM)"] },
];

export default function StreamAdvisorPage() {
  const [streams, setStreams] = useState<StreamAdvisorItem[]>([]);
  const [disclaimer, setDisclaimer] = useState("");
  const [selectedCuriosities, setSelectedCuriosities] = useState<string[]>([
    "math",
    "tech",
  ]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void apiRequest<{ disclaimer: string; streams: StreamAdvisorItem[] }>(
      "/api/careers/streams"
    )
      .then((res) => {
        setStreams(res.streams);
        setDisclaimer(res.disclaimer);
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleCuriosity = (id: string) => {
    setSelectedCuriosities((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const getAlignmentLabel = (streamId: string): string => {
    if (selectedCuriosities.length === 0) return "Select interests above to compare";
    const hits = CURIOSITY_TOGGLES.filter(
      (c) => selectedCuriosities.includes(c.id) && c.boosts.includes(streamId)
    ).length;
    if (hits >= 2) return "Strong alignment with your selected interests";
    if (hits === 1) return "Connects with part of your interests";
    return "Explore trade-offs below";
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2 max-w-3xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-900">
          <GitBranch className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
          Class 10 Stream Advisor
        </div>
        <h1 className="section-heading font-bold text-slate-950">
          Understand what each Class 11–12 stream opens—and closes
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          Stream choice shouldn&apos;t be driven by board marks or social prestige.
          Toggle what excites you to compare PCM, PCB, PCMB, Commerce, and
          Humanities side by side.
        </p>
      </div>

      {/* Interactive Interest Toggles */}
      <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
        <h2 className="font-display text-base font-bold text-slate-950">
          What are you curious about exploring?
        </h2>
        <div className="flex flex-wrap gap-2.5">
          {CURIOSITY_TOGGLES.map((c) => {
            const active = selectedCuriosities.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleCuriosity(c.id)}
                className={`rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  active
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-stone-300 bg-white text-slate-700 hover:bg-stone-100"
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </section>

      {disclaimer && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950">
          <Info className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{disclaimer}</span>
        </div>
      )}

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-80 rounded-3xl border border-stone-200 bg-white animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {streams.map((stream) => {
            const alignment = getAlignmentLabel(stream.id);
            const isStrong = alignment.startsWith("Strong");
            return (
              <article
                key={stream.id}
                className={`rounded-3xl border bg-white p-6 sm:p-7 shadow-xs space-y-5 ${
                  isStrong
                    ? "border-teal-500 ring-2 ring-teal-500/10"
                    : "border-stone-200"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="font-display text-xl font-bold text-slate-950">
                    {stream.name}
                  </h2>
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      isStrong
                        ? "bg-teal-100 text-teal-900"
                        : "bg-stone-100 text-slate-700"
                    }`}
                  >
                    {alignment}
                  </span>
                </div>

                <p className="text-sm text-slate-700">{stream.ideal_if}</p>

                <div className="space-y-3 text-xs sm:text-sm text-slate-700">
                  <div>
                    <strong className="text-slate-950">Typical Subjects:</strong>
                    <p className="mt-0.5 text-slate-600">
                      {stream.core_subjects.join(" · ")}
                    </p>
                  </div>

                  <div>
                    <strong className="text-slate-950">
                      Pathways Opened Directly:
                    </strong>
                    <ul className="list-disc pl-5 mt-1 space-y-1 text-slate-600">
                      {stream.opens_directly.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl bg-amber-50/70 border border-amber-200/70 p-3.5">
                    <strong className="text-amber-950">
                      Important Trade-offs:
                    </strong>
                    <ul className="list-disc pl-5 mt-1 space-y-1 text-xs text-amber-950/90">
                      {stream.trade_offs.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <strong className="text-slate-950">
                      Sample Careers in PATHFINDER ({stream.primary_careers.length} primary):
                    </strong>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {stream.primary_careers.slice(0, 6).map((c) => (
                        <Link
                          key={c.id}
                          href={`/careers/${c.id}`}
                          className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:border-indigo-400 hover:text-indigo-800 no-underline"
                        >
                          {c.title}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="rounded-3xl border border-stone-200 bg-slate-900 p-6 sm:p-8 text-white flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Still deciding?
          </div>
          <p className="font-display text-lg font-bold">
            Talk with the PATHFINDER Discovery Engine to uncover your interests
            first.
          </p>
        </div>
        <Link
          href="/discover"
          className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-slate-950 hover:bg-stone-100 no-underline"
        >
          <span>Launch AI Discovery</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
