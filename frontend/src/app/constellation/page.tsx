"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import * as d3 from "d3";
import {
  ArrowRight,
  Compass,
  Network,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { apiRequest } from "@/lib/api";

interface ConstellationNode extends d3.SimulationNodeDatum {
  id: string;
  career_id?: string;
  label: string;
  type: "career" | "subject" | "category";
  group: string;
  short_description?: string;
  skills?: string[];
  degrees?: string[];
  streams?: string[];
  subjects?: string[];
  interest_tags?: string[];
  has_simulation?: boolean;
}

interface ConstellationLink {
  source: string;
  target: string;
  relation: "belongs_to" | "uses_subject" | "interdisciplinary_bridge";
}

interface ConstellationPayload {
  nodes: ConstellationNode[];
  links: ConstellationLink[];
  categories: string[];
  subjects: string[];
}

interface PositionedGraph {
  nodes: (ConstellationNode & { x: number; y: number })[];
  links: {
    sourceId: string;
    targetId: string;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    relation: ConstellationLink["relation"];
  }[];
}

const WIDTH = 900;
const HEIGHT = 600;

export default function CareerConstellationPage() {
  const [raw, setRaw] = useState<ConstellationPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [subjectFilter, setSubjectFilter] = useState<string>("All");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    "career:aerospace-engineer"
  );
  const [zoom, setZoom] = useState<number>(1);

  useEffect(() => {
    setLoading(true);
    void apiRequest<ConstellationPayload>("/api/constellation")
      .then((res) => setRaw(res))
      .catch((err) =>
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Could not load Career Constellation."
        )
      )
      .finally(() => setLoading(false));
  }, []);

  // Compute deterministic D3 force-directed coordinates once data arrives
  const graph: PositionedGraph | null = useMemo(() => {
    if (!raw) return null;

    const simNodes = raw.nodes.map((n) => ({ ...n }));
    const simLinks = raw.links.map((l) => ({
      source: l.source,
      target: l.target,
      relation: l.relation,
    }));

    const simulation = d3
      .forceSimulation<ConstellationNode>(simNodes)
      .force(
        "link",
        d3
          .forceLink<
            ConstellationNode,
            d3.SimulationLinkDatum<ConstellationNode> & { relation: string }
          >(simLinks)
          .id((d) => d.id)
          .distance((d) =>
            d.relation === "belongs_to"
              ? 88
              : d.relation === "uses_subject"
                ? 115
                : 135
          )
          .strength((d) => (d.relation === "belongs_to" ? 0.8 : 0.35))
      )
      .force("charge", d3.forceManyBody().strength(-240))
      .force("center", d3.forceCenter(WIDTH / 2, HEIGHT / 2))
      .force(
        "collide",
        d3
          .forceCollide<ConstellationNode>()
          .radius((d) => (d.type === "category" ? 36 : d.type === "subject" ? 30 : 24))
      )
      .stop();

    for (let i = 0; i < 220; i++) {
      simulation.tick();
    }

    const posNodes = simNodes.map((n) => ({
      ...n,
      x: Math.max(55, Math.min(WIDTH - 55, n.x ?? WIDTH / 2)),
      y: Math.max(45, Math.min(HEIGHT - 45, n.y ?? HEIGHT / 2)),
    }));
    const byId = new Map(posNodes.map((n) => [n.id, n]));

    const posLinks = raw.links
      .map((l) => {
        const s = byId.get(l.source);
        const t = byId.get(l.target);
        if (!s || !t) return null;
        return {
          sourceId: l.source,
          targetId: l.target,
          x1: s.x,
          y1: s.y,
          x2: t.x,
          y2: t.y,
          relation: l.relation,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return { nodes: posNodes, links: posLinks };
  }, [raw]);

  const activeFilterIds = useMemo(() => {
    if (!graph) return new Set<string>();
    const hasFilter = subjectFilter !== "All" || categoryFilter !== "All";
    if (!hasFilter) return null;

    const matchingCareers = new Set<string>();
    for (const n of graph.nodes) {
      if (n.type !== "career") continue;
      const subjOk =
        subjectFilter === "All" ||
        (n.subjects || []).includes(subjectFilter);
      const catOk = categoryFilter === "All" || n.group === categoryFilter;
      if (subjOk && catOk) matchingCareers.add(n.id);
    }

    const visible = new Set<string>(matchingCareers);
    if (subjectFilter !== "All") visible.add(`subj:${subjectFilter}`);
    if (categoryFilter !== "All") visible.add(`cat:${categoryFilter}`);
    for (const l of graph.links) {
      if (matchingCareers.has(l.sourceId)) visible.add(l.targetId);
      if (matchingCareers.has(l.targetId)) visible.add(l.sourceId);
    }
    return visible;
  }, [graph, subjectFilter, categoryFilter]);

  const selectedNode = useMemo(
    () => graph?.nodes.find((n) => n.id === selectedNodeId) || null,
    [graph, selectedNodeId]
  );

  const connectedNodes = useMemo(() => {
    if (!graph || !selectedNode) return [];
    const ids = new Set<string>();
    for (const l of graph.links) {
      if (l.sourceId === selectedNode.id) ids.add(l.targetId);
      if (l.targetId === selectedNode.id) ids.add(l.sourceId);
    }
    return graph.nodes.filter((n) => ids.has(n.id));
  }, [graph, selectedNode]);

  const vbWidth = WIDTH / zoom;
  const vbHeight = HEIGHT / zoom;
  const vbX = (WIDTH - vbWidth) / 2;
  const vbY = (HEIGHT - vbHeight) / 2;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-teal-900">
            <Network className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
            Career Constellation · D3 Network Explorer
          </div>
          <h1 className="section-heading font-bold text-slate-950">
            See how subjects, skills, degrees &amp; professions connect
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Filter by a school subject or career category, click any star in
            the network, and trace unexpected bridges between fields.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.9, +(z + 0.2).toFixed(1)))}
            aria-label="Zoom in constellation"
            className="rounded-xl border border-stone-300 bg-white p-2.5 text-slate-700 hover:bg-stone-50 cursor-pointer"
          >
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.2).toFixed(1)))}
            aria-label="Zoom out constellation"
            className="rounded-xl border border-stone-300 bg-white p-2.5 text-slate-700 hover:bg-stone-50 cursor-pointer"
          >
            <ZoomOut className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setSubjectFilter("All");
              setCategoryFilter("All");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-stone-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {/* Filters */}
      {raw && (
        <div className="rounded-3xl border border-stone-200 bg-white p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1">
              Explore by Subject:
            </span>
            {["All", ...raw.subjects].map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSubjectFilter(subj)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  subjectFilter === subj
                    ? "border-amber-600 bg-amber-500 text-white"
                    : "border-stone-300 bg-white text-slate-700 hover:bg-stone-100"
                }`}
              >
                {subj}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1">
              Category:
            </span>
            {["All", ...raw.categories].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  categoryFilter === cat
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-stone-300 bg-white text-slate-700 hover:bg-stone-100"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {errorMsg}
        </div>
      )}

      {loading || !graph ? (
        <div className="h-[520px] rounded-3xl border border-stone-200 bg-slate-950 animate-pulse" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Interactive D3 SVG Constellation */}
          <figure className="lg:col-span-8 rounded-3xl border border-slate-800 bg-slate-950 p-4 shadow-md space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 px-2 text-xs text-slate-300">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-amber-400" aria-hidden="true" />
                  Subject
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-teal-400" aria-hidden="true" />
                  Category
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-indigo-400 ring-2 ring-amber-300" aria-hidden="true" />
                  Career (Gold ring = CareerVerse simulation)
                </span>
              </div>
            </div>

            <svg
              viewBox={`${vbX} ${vbY} ${vbWidth} ${vbHeight}`}
              role="img"
              aria-label="Interactive Career Constellation network connecting subjects, categories, and careers"
              className="w-full h-[460px] sm:h-[540px] rounded-2xl bg-[radial-gradient(circle_at_center,_#1e293b_0%,_#090d1a_100%)]"
            >
              <title>Career Constellation Graph</title>

              {/* Edges */}
              {graph.links.map((l, idx) => {
                const isTouchingSelected =
                  l.sourceId === selectedNodeId || l.targetId === selectedNodeId;
                const isFilteredOut =
                  activeFilterIds !== null &&
                  (!activeFilterIds.has(l.sourceId) ||
                    !activeFilterIds.has(l.targetId));

                return (
                  <line
                    key={idx}
                    x1={l.x1}
                    y1={l.y1}
                    x2={l.x2}
                    y2={l.y2}
                    stroke={
                      isTouchingSelected
                        ? "#fbbf24"
                        : l.relation === "interdisciplinary_bridge"
                          ? "#a78bfa"
                          : "#475569"
                    }
                    strokeWidth={isTouchingSelected ? 2.2 : 1}
                    strokeOpacity={
                      isFilteredOut ? 0.08 : isTouchingSelected ? 0.95 : 0.35
                    }
                    strokeDasharray={
                      l.relation === "interdisciplinary_bridge" ? "4 3" : undefined
                    }
                  />
                );
              })}

              {/* Nodes */}
              {graph.nodes.map((node) => {
                const isSelected = node.id === selectedNodeId;
                const isDimmed =
                  activeFilterIds !== null && !activeFilterIds.has(node.id);
                const radius =
                  node.type === "category"
                    ? 13
                    : node.type === "subject"
                      ? 10.5
                      : 8.5;
                const fill =
                  node.type === "category"
                    ? "#2dd4bf"
                    : node.type === "subject"
                      ? "#fbbf24"
                      : "#818cf8";

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    opacity={isDimmed ? 0.16 : 1}
                    onClick={() => setSelectedNodeId(node.id)}
                    style={{ cursor: "pointer" }}
                  >
                    {node.has_simulation && (
                      <circle
                        r={radius + 4}
                        fill="none"
                        stroke="#fbbf24"
                        strokeWidth="1.6"
                      />
                    )}
                    <circle
                      r={isSelected ? radius + 3 : radius}
                      fill={fill}
                      stroke={isSelected ? "#ffffff" : "#0f172a"}
                      strokeWidth={isSelected ? 3 : 1.5}
                    />
                    <text
                      y={radius + 13}
                      textAnchor="middle"
                      fontSize={node.type === "career" ? "9" : "10.5"}
                      fontWeight={
                        isSelected || node.type !== "career" ? "700" : "500"
                      }
                      fill={isSelected ? "#fef08a" : "#e2e8f0"}
                    >
                      {node.label.length > 22
                        ? `${node.label.slice(0, 20)}…`
                        : node.label}
                    </text>
                  </g>
                );
              })}
            </svg>

            <figcaption className="text-[11px] text-slate-400 px-2">
              Dashed purple lines show interdisciplinary bridges connecting
              professions across different categories.
            </figcaption>
          </figure>

          {/* Accessible Node Inspector & Keyboard Navigator */}
          <aside className="lg:col-span-4 space-y-4">
            {selectedNode && (
              <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
                <div className="space-y-1">
                  <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    {selectedNode.type === "career"
                      ? selectedNode.group
                      : selectedNode.type === "subject"
                        ? "School Subject Hub"
                        : "Career Category Hub"}
                  </span>
                  <h2 className="font-display text-xl font-bold text-slate-950">
                    {selectedNode.label}
                  </h2>
                </div>

                {selectedNode.type === "career" ? (
                  <div className="space-y-4 text-xs sm:text-sm text-slate-700">
                    <p>{selectedNode.short_description}</p>

                    {selectedNode.subjects && selectedNode.subjects.length > 0 && (
                      <div>
                        <p className="text-xs font-bold text-slate-500 mb-1">
                          Subjects Involved
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedNode.subjects.map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => {
                                if (raw?.subjects.includes(s)) {
                                  setSubjectFilter(s);
                                  setSelectedNodeId(`subj:${s}`);
                                }
                              }}
                              className="rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-950 cursor-pointer"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedNode.skills && selectedNode.skills.length > 0 && (
                      <div>
                        <p className="text-xs font-bold text-slate-500 mb-1">
                          Core Skills
                        </p>
                        <p className="text-xs text-slate-700">
                          {selectedNode.skills.join(" · ")}
                        </p>
                      </div>
                    )}

                    {selectedNode.degrees && selectedNode.degrees.length > 0 && (
                      <div>
                        <p className="text-xs font-bold text-slate-500 mb-1">
                          Degree Pathways
                        </p>
                        <p className="text-xs text-slate-700">
                          {selectedNode.degrees[0]}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 pt-2">
                      <Link
                        href={`/careers/${selectedNode.career_id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 no-underline"
                      >
                        <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Full Career Guide</span>
                      </Link>
                      {selectedNode.has_simulation && (
                        <Link
                          href={`/careerverse/${selectedNode.career_id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400 no-underline"
                        >
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Simulate Workplace</span>
                        </Link>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-600">
                    Connected to{" "}
                    <strong>{connectedNodes.length}</strong> professions and
                    pathways in PATHFINDER. Select any connected node below to
                    inspect it.
                  </p>
                )}

                {connectedNodes.length > 0 && (
                  <div className="pt-3 border-t border-stone-200 space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Connected Nodes ({connectedNodes.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto">
                      {connectedNodes.map((cn) => (
                        <button
                          key={cn.id}
                          type="button"
                          onClick={() => setSelectedNodeId(cn.id)}
                          className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:border-indigo-400 hover:bg-indigo-50 cursor-pointer"
                        >
                          {cn.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Keyboard-Accessible Quick Jump List */}
            <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-slate-950">
                  Browse Nodes (Keyboard Index)
                </h3>
                <Link
                  href="/explore"
                  className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:underline no-underline"
                >
                  List View <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto">
                {graph.nodes
                  .filter(
                    (n) =>
                      n.type === "career" &&
                      (activeFilterIds === null || activeFilterIds.has(n.id))
                  )
                  .map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => setSelectedNodeId(n.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        selectedNodeId === n.id
                          ? "bg-slate-900 text-white"
                          : "bg-stone-100 text-slate-700 hover:bg-stone-200"
                      }`}
                    >
                      {n.label}
                    </button>
                  ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
