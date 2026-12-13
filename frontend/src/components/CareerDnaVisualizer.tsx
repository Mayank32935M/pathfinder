"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Dna, Info, Play, Sparkles } from "lucide-react";

export interface CareerDnaDimension {
  id: string;
  label: string;
  short_label: string;
  color: string;
  description: string;
  signal_weight: number;
  visual_strength: number;
  indication: string;
  matching_careers: {
    id: string;
    title: string;
    category: string;
    has_simulation: boolean;
  }[];
}

export interface CareerDnaPayload {
  has_assessment: boolean;
  student_context: {
    current_class: string;
    stream: string;
    stated_ambitions: string[];
    discovered_interests: string[];
  };
  hands_on_signal: number;
  dimensions: CareerDnaDimension[];
  top_strands: string[];
  recommended_simulations: {
    id: string;
    title: string;
    subtitle: string;
    theme: string;
    overlap: number;
  }[];
  exploratory_disclaimer: string;
}

export function CareerDnaVisualizer({ data }: { data: CareerDnaPayload }) {
  const [selectedId, setSelectedId] = useState<string>(
    data.dimensions[0]?.id || "analytical"
  );

  const selected =
    data.dimensions.find((d) => d.id === selectedId) || data.dimensions[0];

  // Build 6-axis hexagon coordinates in a 320x320 viewBox
  const cx = 160;
  const cy = 160;
  const maxR = 112;
  const count = data.dimensions.length || 6;

  const getPoint = (index: number, pct: number) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const r = (pct / 100) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const polygonPoints = data.dimensions
    .map((d, i) => {
      const p = getPoint(i, d.visual_strength);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div className="space-y-8">
      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Left: Interactive Radar Hexagon + Legend */}
        <figure className="lg:col-span-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700">
              <Dna className="h-4 w-4" aria-hidden="true" />
              Exploratory Interest Web
            </span>
            <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
              {data.has_assessment ? "From Assessment" : "Profile Preview"}
            </span>
          </div>

          <svg
            viewBox="0 0 320 320"
            role="img"
            aria-label="Career DNA 6-dimension interest radar chart"
            className="mx-auto w-full max-w-[300px]"
          >
            <title>
              Career DNA Interest Web across Analytical Thinking, Creative
              Exploration, Scientific Curiosity, Technology Interest, Social
              Interaction, and Business Orientation.
            </title>

            {/* Concentric hexagon guide rings */}
            {[25, 50, 75, 100].map((ring) => {
              const pts = data.dimensions
                .map((_, i) => {
                  const p = getPoint(i, ring);
                  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                })
                .join(" ");
              return (
                <polygon
                  key={ring}
                  points={pts}
                  fill="none"
                  stroke="#e5dfd3"
                  strokeWidth="1"
                />
              );
            })}

            {/* Axis lines */}
            {data.dimensions.map((d, i) => {
              const outer = getPoint(i, 100);
              const labelPos = getPoint(i, 118);
              return (
                <g key={d.id}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={outer.x}
                    y2={outer.y}
                    stroke="#e5dfd3"
                    strokeWidth="1"
                  />
                  <text
                    x={labelPos.x}
                    y={labelPos.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="10"
                    fontWeight={selectedId === d.id ? "700" : "600"}
                    fill={selectedId === d.id ? "#141b2d" : "#64748b"}
                  >
                    {d.short_label}
                  </text>
                </g>
              );
            })}

            {/* Student DNA polygon */}
            <polygon
              points={polygonPoints}
              fill="rgba(79, 70, 229, 0.16)"
              stroke="#4f46e5"
              strokeWidth="2.5"
              className="dna-polygon-shape"
            />

            {/* Vertex dots */}
            {data.dimensions.map((d, i) => {
              const pt = getPoint(i, d.visual_strength);
              const isSelected = selectedId === d.id;
              return (
                <circle
                  key={d.id}
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? 6.5 : 4.5}
                  fill={d.color}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
              );
            })}
          </svg>

          <figcaption className="text-xs text-slate-500 text-center">
            Select any strand on the right to inspect how it connects to careers
            and CareerVerse simulations.
          </figcaption>
        </figure>

        {/* Right: Interactive DNA Strand Meters */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-950">
              Your 6 Interest Strands
            </h2>
            <div className="space-y-2.5">
              {data.dimensions.map((d) => {
                const isSelected = d.id === selectedId;
                return (
                  <button
                    key={d.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedId(d.id)}
                    className={`w-full text-left rounded-2xl border p-3.5 transition cursor-pointer ${
                      isSelected
                        ? "border-slate-900 bg-stone-50 shadow-xs"
                        : "border-stone-200 bg-white hover:bg-stone-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-display text-sm font-bold text-slate-950">
                        {d.label}
                      </span>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: `${d.color}18`,
                          color: d.color,
                        }}
                      >
                        {d.indication}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
                      <div
                        className="dna-bar-fill h-full rounded-full"
                        style={{
                          width: `${d.visual_strength}%`,
                          backgroundColor: d.color,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Strand Detail */}
          {selected && (
            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-slate-950">
                  {selected.label} — What this looks like in work
                </h3>
                <span
                  className="rounded-full px-3 py-1 text-xs font-bold"
                  style={{
                    backgroundColor: `${selected.color}18`,
                    color: selected.color,
                  }}
                >
                  {selected.indication}
                </span>
              </div>
              <p className="text-sm text-slate-600">{selected.description}</p>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Careers connected with this strand
                </p>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {selected.matching_careers.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-stone-200 bg-stone-50/70 p-3 flex flex-col justify-between gap-2"
                    >
                      <div>
                        <span className="text-[10px] font-bold text-slate-500">
                          {c.category}
                        </span>
                        <p className="font-display text-xs font-bold text-slate-950">
                          {c.title}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <Link
                          href={`/careers/${c.id}`}
                          className="font-bold text-indigo-700 hover:underline no-underline"
                        >
                          Pathway →
                        </Link>
                        {c.has_simulation && (
                          <Link
                            href={`/careerverse/${c.id}`}
                            className="inline-flex items-center gap-1 font-bold text-amber-800 hover:underline no-underline"
                          >
                            <Play className="h-3 w-3" aria-hidden="true" />
                            Simulate
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recommended CareerVerse Simulations + Exploratory Disclaimer */}
      <section className="rounded-3xl border border-stone-200 bg-slate-900 p-6 sm:p-8 text-white space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Recommended Simulations for Your DNA
            </div>
            <h2 className="font-display text-xl font-bold mt-1">
              Test these interests inside CareerVerse
            </h2>
          </div>
          <Link
            href="/careerverse"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-950 hover:bg-stone-100 no-underline"
          >
            All 5 Simulations <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {data.recommended_simulations.map((sim) => (
            <Link
              key={sim.id}
              href={`/careerverse/${sim.id}`}
              className="rounded-2xl border border-white/15 bg-white/10 p-4 hover:bg-white/15 transition no-underline text-white space-y-1.5"
            >
              <p className="font-display text-base font-bold">{sim.title}</p>
              <p className="text-xs text-slate-300">{sim.subtitle}</p>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 pt-1">
                Enter Workplace <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3.5 flex items-start gap-3 text-xs text-amber-950">
        <Info className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{data.exploratory_disclaimer}</span>
      </div>
    </div>
  );
}
