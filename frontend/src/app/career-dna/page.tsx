"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Dna, Network, Sparkles } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import {
  CareerDnaPayload,
  CareerDnaVisualizer,
} from "@/components/CareerDnaVisualizer";

export default function CareerDnaPage() {
  const { user, loginDemo } = useAuth();
  const [dna, setDna] = useState<CareerDnaPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const loadDna = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await apiRequest<CareerDnaPayload>("/api/career-dna");
      setDna(res);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not load Career DNA."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDna();
  }, [loadDna, user]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-900">
            <Dna className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            Career DNA · Interactive Interest Profile
          </div>
          <h1 className="section-heading font-bold text-slate-950">
            See how your curiosities combine
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Your Career DNA blends your onboarding subjects, Discovery chat,
            and scenario choices into six exploratory dimensions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {!user && (
            <button
              type="button"
              onClick={() => void loginDemo("class10_undecided")}
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
            >
              Load Demo Student DNA
            </button>
          )}
          <Link
            href="/discover"
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-stone-50 no-underline"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            <span>
              {dna?.has_assessment ? "Retake Discovery" : "Take Discovery Assessment"}
            </span>
          </Link>
          <Link
            href="/constellation"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 no-underline"
          >
            <Network className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open Career Constellation</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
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

      {loading || !dna ? (
        <div className="h-96 rounded-3xl border border-stone-200 bg-white animate-pulse" />
      ) : (
        <CareerDnaVisualizer data={dna} />
      )}
    </div>
  );
}
