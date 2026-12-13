"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Compass,
  GraduationCap,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { CareerRecord } from "@/types/career";

export default function CareerDetailPage() {
  const params = useParams<{ id: string }>();
  const careerId = params?.id;
  const { user, profile } = useAuth();

  const [career, setCareer] = useState<CareerRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!careerId) return;
    setLoading(true);
    void apiRequest<{ career: CareerRecord }>(`/api/careers/${careerId}`)
      .then((res) => setCareer(res.career))
      .catch((err) =>
        setErrorMsg(
          err instanceof Error ? err.message : "Could not load career details."
        )
      )
      .finally(() => setLoading(false));
  }, [careerId]);

  const toggleSave = async () => {
    if (!career) return;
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
      setCareer({ ...career, is_saved: !career.is_saved });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save action failed.");
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-96 rounded-3xl border border-stone-200 bg-white animate-pulse" />
      </div>
    );
  }

  if (!career) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 space-y-4">
        <p className="text-red-700 font-semibold">
          {errorMsg || "Career not found."}
        </p>
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Explore Careers
        </Link>
      </div>
    );
  }

  const studentStageHighlight =
    profile?.current_class === "Class 9" || profile?.current_class === "Class 10"
      ? "Class 9-10"
      : profile?.current_class === "Class 11" ||
          profile?.current_class === "Class 12"
        ? "Class 11-12"
        : "";

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-950 no-underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Career Library
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void toggleSave()}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold cursor-pointer ${
              career.is_saved
                ? "border-teal-600 bg-teal-50 text-teal-900"
                : "border-stone-300 bg-white text-slate-800 hover:bg-stone-50"
            }`}
          >
            {career.is_saved ? (
              <BookmarkCheck className="h-4 w-4 text-teal-600" aria-hidden="true" />
            ) : (
              <Bookmark className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{career.is_saved ? "Saved in My Space" : "Save Career"}</span>
          </button>

          <Link
            href={
              ["aerospace-engineer", "neuroscientist", "game-designer", "architect", "digital-forensics-specialist"].includes(
                career.id
              )
                ? `/careerverse/${career.id}`
                : "/careerverse"
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 no-underline"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>
              {["aerospace-engineer", "neuroscientist", "game-designer", "architect", "digital-forensics-specialist"].includes(
                career.id
              )
                ? "Simulate in CareerVerse"
                : "Try CareerVerse"}
            </span>
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {errorMsg}
        </div>
      )}

      {/* Hero Card */}
      <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-10 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-bold text-white">
            {career.category}
          </span>
          {career.environment.map((env) => (
            <span
              key={env}
              className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-slate-700"
            >
              {env}
            </span>
          ))}
        </div>

        <h1 className="section-heading font-bold text-slate-950">
          {career.title}
        </h1>
        <p className="text-base text-slate-700 leading-relaxed">
          {career.overview}
        </p>

        {/* Career Reality Check (PRD Section 4 Module 04) */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5 space-y-2.5">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-amber-950">
            <AlertCircle className="h-4 w-4 text-amber-700" aria-hidden="true" />
            Career Reality Check — What most students aren&apos;t told
          </div>
          <ul className="space-y-1.5 text-sm text-amber-950/90 list-disc pl-5">
            {career.reality_check.map((point, idx) => (
              <li key={idx}>{point}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Day-to-Day & Qualifications */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-950">
            Day-to-Day Responsibilities
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-700">
            {career.day_to_day.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <CheckCircle2
                  className="h-4 w-4 text-teal-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Core Skills to Build
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {career.required_skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-semibold text-slate-800"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-indigo-600" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-slate-950">
              Qualifications &amp; Indian Pathways
            </h2>
          </div>

          <div className="space-y-3 text-sm text-slate-700">
            <div>
              <strong className="text-slate-950">Required Qualifications:</strong>
              <p className="mt-0.5">{career.required_qualifications}</p>
            </div>
            <div>
              <strong className="text-slate-950">Relevant School Subjects:</strong>
              <p className="mt-0.5">{career.relevant_subjects.join(", ")}</p>
            </div>
            <div>
              <strong className="text-slate-950">Undergraduate Degrees:</strong>
              <ul className="list-disc pl-5 mt-1 space-y-1">
                {career.undergraduate_degrees.map((deg, idx) => (
                  <li key={idx}>{deg}</li>
                ))}
              </ul>
            </div>
            <div>
              <strong className="text-slate-950">Key Entrance Exams:</strong>
              <ul className="list-disc pl-5 mt-1 space-y-1">
                {career.entrance_exams.map((ex, idx) => (
                  <li key={idx}>{ex}</li>
                ))}
              </ul>
            </div>
            <div>
              <strong className="text-slate-950">Eligibility Notes:</strong>
              <p className="mt-0.5">{career.institution_eligibility}</p>
            </div>
          </div>
        </section>
      </div>

      {/* Simplified Stage-Aware Roadmap */}
      <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex items-center gap-2">
          <Compass className="h-5 w-5 text-amber-600" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-slate-950">
            Simplified Career Roadmap
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {Object.entries(career.roadmap).map(([stage, guidance]) => {
            const isCurrent = stage === studentStageHighlight;
            return (
              <div
                key={stage}
                className={`rounded-2xl border p-4 space-y-1.5 ${
                  isCurrent
                    ? "border-indigo-500 bg-indigo-50/70"
                    : "border-stone-200 bg-stone-50/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-slate-950">
                    {stage}
                  </span>
                  {isCurrent && (
                    <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      Your Stage
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {guidance}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Scope, Specializations, Challenges, Alternative Routes */}
      <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs grid gap-6 md:grid-cols-2 text-sm text-slate-700">
        <div className="space-y-3">
          <div>
            <h3 className="font-display font-bold text-slate-950">
              Specializations
            </h3>
            <p className="mt-1">{career.specializations.join(" · ")}</p>
          </div>
          <div>
            <h3 className="font-display font-bold text-slate-950">
              Where Professionals Work
            </h3>
            <p className="mt-1">{career.career_opportunities.join(", ")}</p>
          </div>
          <div>
            <h3 className="font-display font-bold text-slate-950">
              Indian &amp; Global Scope
            </h3>
            <p className="mt-1">{career.indian_and_global_scope}</p>
          </div>
          <div>
            <h3 className="font-display font-bold text-slate-950">
              Indicative Compensation (India)
            </h3>
            <p className="mt-1">{career.indicative_salary_india}</p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <h3 className="font-display font-bold text-slate-950">
              Challenges &amp; Limitations
            </h3>
            <p className="mt-1">{career.challenges_and_limitations}</p>
          </div>
          <div>
            <h3 className="font-display font-bold text-slate-950">
              Alternative Entry Routes
            </h3>
            <p className="mt-1">{career.alternative_entry_routes}</p>
          </div>
          <div>
            <h3 className="font-display font-bold text-slate-950">
              Compatible Class 11–12 Streams
            </h3>
            <p className="mt-1">
              <strong>Primary:</strong>{" "}
              {career.stream_compatibility.primary.join(", ")}
              {career.stream_compatibility.alternative.length > 0 && (
                <>
                  <br />
                  <strong>Alternative / Bridge:</strong>{" "}
                  {career.stream_compatibility.alternative.join(", ")}
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Verified Source Attribution */}
      <footer className="rounded-2xl border border-stone-200 bg-stone-50 px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-teal-600 shrink-0" aria-hidden="true" />
          <span>
            <strong>Verified References:</strong> {career.sources.join(" · ")}
          </span>
        </div>
        <span>Last verified: {career.last_verified}</span>
      </footer>
    </div>
  );
}
