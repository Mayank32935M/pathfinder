"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BrainCircuit,
  CheckCircle2,
  Compass,
  MessageSquare,
  RotateCcw,
  Send,
  SkipForward,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";

interface ChatMessage {
  role: "assistant" | "user";
  text: string;
  skipped?: boolean;
}

interface ScenarioOption {
  id: string;
  label: string;
}

interface ScenarioQuestion {
  id: string;
  dimension: string;
  prompt: string;
  options: ScenarioOption[];
}

interface InterestDimension {
  id: string;
  label: string;
  indication: string;
  signal_weight: number;
}

interface InterestProfile {
  exploratory_notice: string;
  assessment_completion: string;
  stated_ambitions: string[];
  discovered_interests: string[];
  dimensions: InterestDimension[];
}

interface RecommendationCard {
  id: string;
  title: string;
  category: string;
  short_description: string;
  connection_label: string;
  pathway_status: string;
  why_explore: string;
  what_they_do: string;
  eligibility_overview: string;
  potential_challenges: string;
  is_saved: boolean;
}

export default function DiscoverPage() {
  const { user, profile, loginDemo } = useAuth();

  const [activeTab, setActiveTab] = useState<
    "chat" | "assessment" | "recommendations"
  >("chat");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [aiMode, setAiMode] = useState("");

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [statedAmbitions, setStatedAmbitions] = useState<string[]>([]);
  const [discoveredInterests, setDiscoveredInterests] = useState<string[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);

  const [questions, setQuestions] = useState<ScenarioQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submittingAssess, setSubmittingAssess] = useState(false);

  const [interestProfile, setInterestProfile] =
    useState<InterestProfile | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendationCard[]>(
    []
  );
  const [narrativeSummary, setNarrativeSummary] = useState("");

  const loadState = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setErrorMsg("");
    try {
      const state = await apiRequest<{
        messages: ChatMessage[];
        stated_ambitions: string[];
        discovered_interests: string[];
        questions: ScenarioQuestion[];
        assessment_answers: Record<string, string>;
        interest_profile: InterestProfile | null;
        ai_mode: string;
      }>("/api/discovery/state");

      setMessages(state.messages);
      setStatedAmbitions(state.stated_ambitions || []);
      setDiscoveredInterests(state.discovered_interests || []);
      setQuestions(state.questions || []);
      setAnswers(state.assessment_answers || {});
      setAiMode(state.ai_mode);
      if (state.interest_profile?.dimensions) {
        setInterestProfile(state.interest_profile);
        const recs = await apiRequest<{
          recommendations: RecommendationCard[];
          narrative_summary: string;
        }>("/api/discovery/recommendations");
        setRecommendations(recs.recommendations);
        setNarrativeSummary(recs.narrative_summary);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not load discovery session."
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  const sendChat = async (skip = false) => {
    if (!skip && !chatInput.trim()) return;
    setChatBusy(true);
    setErrorMsg("");
    try {
      const res = await apiRequest<{
        messages: ChatMessage[];
        stated_ambitions: string[];
        discovered_interests: string[];
        ai_mode: string;
      }>("/api/discovery/chat", {
        method: "POST",
        body: JSON.stringify({
          message: skip ? "" : chatInput.trim(),
          skip,
        }),
      });
      setMessages(res.messages);
      setStatedAmbitions(res.stated_ambitions || []);
      setDiscoveredInterests(res.discovered_interests || []);
      setAiMode(res.ai_mode);
      if (!skip) setChatInput("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not process reply."
      );
    } finally {
      setChatBusy(false);
    }
  };

  const resetChat = async () => {
    setChatBusy(true);
    try {
      const state = await apiRequest<{
        messages: ChatMessage[];
        stated_ambitions: string[];
        discovered_interests: string[];
      }>("/api/discovery/reset", { method: "POST" });
      setMessages(state.messages);
      setStatedAmbitions(state.stated_ambitions || []);
      setDiscoveredInterests(state.discovered_interests || []);
    } finally {
      setChatBusy(false);
    }
  };

  const handleAssessmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingAssess(true);
    setErrorMsg("");
    try {
      const res = await apiRequest<{
        interest_profile: InterestProfile;
        recommendations: RecommendationCard[];
        narrative_summary: string;
      }>("/api/discovery/assessment", {
        method: "POST",
        body: JSON.stringify({ answers }),
      });
      setInterestProfile(res.interest_profile);
      setRecommendations(res.recommendations);
      setNarrativeSummary(res.narrative_summary);
      setActiveTab("recommendations");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not compute recommendations."
      );
    } finally {
      setSubmittingAssess(false);
    }
  };

  const toggleSaveCareer = async (rec: RecommendationCard) => {
    try {
      if (rec.is_saved) {
        await apiRequest(`/api/careers/${rec.id}/save`, { method: "DELETE" });
      } else {
        await apiRequest(`/api/careers/${rec.id}/save`, {
          method: "POST",
          body: JSON.stringify({ note: rec.why_explore }),
        });
      }
      setRecommendations((prev) =>
        prev.map((r) => (r.id === rec.id ? { ...r, is_saved: !r.is_saved } : r))
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save failed.");
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center space-y-5 shadow-sm">
          <BrainCircuit className="h-10 w-10 mx-auto text-indigo-600" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-slate-950">
            Start AI Career Discovery
          </h1>
          <p className="text-sm text-slate-600 max-w-lg mx-auto">
            Create your student profile or launch a Demo Student persona so
            PATHFINDER can tailor questions to your class and save your
            interest profile.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => void loginDemo("class10_undecided")}
              className="rounded-2xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              Launch Demo Student (Class 10)
            </button>
            <Link
              href="/onboarding"
              className="rounded-2xl border border-stone-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 hover:bg-stone-50 no-underline"
            >
              Create My Profile
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const answeredCount = questions.filter((q) => answers[q.id]).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header + Stage Switcher */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-bold text-indigo-900">
              <BrainCircuit className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
              Pathfinder Discovery Engine
            </span>
            {aiMode && (
              <span className="rounded-full bg-stone-100 px-3 py-1 text-[11px] font-medium text-slate-600">
                {aiMode}
              </span>
            )}
          </div>
          <h1 className="section-heading font-bold text-slate-950">
            Discover what genuinely sparks your curiosity
          </h1>
          <p className="text-sm text-slate-600">
            Tailored for{" "}
            <strong className="text-slate-900">
              {profile?.current_class || "your class"}
            </strong>{" "}
            {profile?.stream && profile.stream !== "Undecided"
              ? `(${profile.stream})`
              : ""}
            . Combine conversation + scenario choices for explainable career
            recommendations.
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-2xl border border-stone-200 bg-white p-1.5 gap-1 shadow-xs">
          {[
            { id: "chat" as const, label: "1. AI Conversation", icon: MessageSquare },
            {
              id: "assessment" as const,
              label: `2. Scenarios (${answeredCount}/${questions.length || 6})`,
              icon: Compass,
            },
            {
              id: "recommendations" as const,
              label: `3. Matches (${recommendations.length})`,
              icon: Sparkles,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-stone-100"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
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

      {loading ? (
        <div className="h-80 rounded-3xl border border-stone-200 bg-white animate-pulse" />
      ) : activeTab === "chat" ? (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Conversation Column */}
          <section className="lg:col-span-8 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h2 className="font-display text-base font-bold text-slate-950">
                Conversational Exploration
              </h2>
              <button
                type="button"
                onClick={() => void resetChat()}
                disabled={chatBusy}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Restart Chat
              </button>
            </div>

            <div className="space-y-3 max-h-[26rem] overflow-y-auto pr-1">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${
                    m.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      m.role === "user"
                        ? m.skipped
                          ? "bg-stone-100 text-slate-500 italic"
                          : "bg-slate-900 text-white"
                        : "border border-stone-200 bg-stone-50 text-slate-800"
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {chatBusy && (
                <div className="inline-block rounded-2xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-xs text-slate-500 animate-pulse">
                  Thinking of the next question...
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendChat(false);
              }}
              className="space-y-3 border-t border-stone-100 pt-4"
            >
              <label htmlFor="discovery-chat-input" className="visually-hidden">
                Share your interests or thoughts
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="discovery-chat-input"
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      void sendChat(false);
                    }
                  }}
                  placeholder="Type honestly—e.g., I love solving logic puzzles and editing videos..."
                  className="pf-input flex-1"
                />
                <button
                  type="submit"
                  disabled={chatBusy || !chatInput.trim()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Send</span>
                </button>
                <button
                  type="button"
                  disabled={chatBusy}
                  onClick={() => void sendChat(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-3 text-xs font-semibold text-slate-700 hover:bg-stone-50 cursor-pointer"
                >
                  <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Skip</span>
                </button>
              </div>
            </form>
          </section>

          {/* Live Signals Sidebar */}
          <aside className="lg:col-span-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-5">
            <h2 className="font-display text-base font-bold text-slate-950">
              Live Discovery Signals
            </h2>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Stated Ambitions (From Onboarding)
              </p>
              {statedAmbitions.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {statedAmbitions.map((a, i) => (
                    <span
                      key={i}
                      className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-semibold text-slate-800"
                    >
                      {a}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  None stated yet—completely fine!
                </p>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Independently Discovered Interests
              </p>
              {discoveredInterests.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {discoveredInterests.map((item, i) => (
                    <span
                      key={i}
                      className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-900"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Share 1–2 replies to surface recurring themes.
                </p>
              )}
            </div>

            <div className="rounded-2xl bg-indigo-50/70 border border-indigo-200 p-4 space-y-3">
              <p className="text-xs text-indigo-950 leading-relaxed">
                Ready for the 6 quick scenario questions? Combining chat +
                scenarios builds your full exploratory interest profile.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("assessment")}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
              >
                <span>Continue to Scenarios</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </aside>
        </div>
      ) : activeTab === "assessment" ? (
        <form onSubmit={handleAssessmentSubmit} className="space-y-6">
          <div className="grid gap-5 md:grid-cols-2">
            {questions.map((q, idx) => (
              <fieldset
                key={q.id}
                className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-3"
              >
                <legend className="px-2 text-xs font-bold uppercase tracking-wider text-indigo-700">
                  {idx + 1}. {q.dimension}
                </legend>
                <p className="font-display text-sm sm:text-base font-bold text-slate-950">
                  {q.prompt}
                </p>
                <div className="space-y-2 pt-1">
                  {q.options.map((opt) => {
                    const checked = answers[q.id] === opt.id;
                    return (
                      <label
                        key={opt.id}
                        className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs sm:text-sm cursor-pointer transition ${
                          checked
                            ? "border-slate-900 bg-stone-50 font-semibold text-slate-950"
                            : "border-stone-200 bg-white text-slate-700 hover:bg-stone-50"
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          value={opt.id}
                          checked={checked}
                          onChange={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))
                          }
                          className="mt-0.5 accent-slate-900"
                        />
                        <span>{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-stone-200 bg-white p-6">
            <p className="text-xs sm:text-sm text-slate-600">
              {answeredCount} of {questions.length} scenarios selected.
              Recommendations combine your class, subjects, chat, and scenarios.
            </p>
            <button
              type="submit"
              disabled={submittingAssess || answeredCount === 0}
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>
                {submittingAssess
                  ? "Generating Profile & Matches..."
                  : "View Interest Profile & Careers"}
              </span>
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-8">
          {/* Interest Profile */}
          {interestProfile && (
            <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-950">
                    Your Exploratory Interest Profile
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    {narrativeSummary}
                  </p>
                </div>
                <span className="rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-xs font-bold text-teal-900">
                  {interestProfile.assessment_completion}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {interestProfile.dimensions.map((d) => {
                  const isStrong = d.indication.startsWith("Strong");
                  const isMod = d.indication.startsWith("Moderate");
                  return (
                    <div
                      key={d.id}
                      className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4 space-y-1.5"
                    >
                      <p className="text-xs font-bold text-slate-900">
                        {d.label}
                      </p>
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isStrong
                            ? "bg-teal-600 text-white"
                            : isMod
                              ? "bg-amber-100 text-amber-950"
                              : "bg-stone-200 text-slate-700"
                        }`}
                      >
                        {d.indication}
                      </span>
                    </div>
                  );
                })}
              </div>

              <p className="text-xs text-slate-500">
                {interestProfile.exploratory_notice}
              </p>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <Link
                  href="/career-dna"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 no-underline"
                >
                  Open Interactive Career DNA →
                </Link>
                <Link
                  href="/careerverse"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100 no-underline"
                >
                  Simulate Careers in CareerVerse →
                </Link>
                <Link
                  href="/constellation"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-stone-50 no-underline"
                >
                  View Career Constellation →
                </Link>
              </div>
            </section>
          )}

          {/* Recommendations Grid */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold text-slate-950">
                Careers Worth Exploring ({recommendations.length})
              </h2>
              <Link
                href="/explore"
                className="text-sm font-bold text-indigo-700 hover:underline no-underline"
              >
                Browse all 24 careers →
              </Link>
            </div>

            {recommendations.length === 0 ? (
              <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center space-y-3">
                <p className="text-sm text-slate-600">
                  Complete the scenario assessment first to unlock personalized
                  recommendations.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("assessment")}
                  className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
                >
                  Go to Scenarios
                </button>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {recommendations.map((rec) => (
                  <article
                    key={rec.id}
                    className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded-full bg-stone-100 px-3 py-1 text-[11px] font-bold text-slate-700">
                          {rec.category}
                        </span>
                        <button
                          type="button"
                          onClick={() => void toggleSaveCareer(rec)}
                          aria-label={rec.is_saved ? "Unsave career" : "Save career"}
                          className="p-1 text-slate-500 hover:text-teal-700 cursor-pointer"
                        >
                          {rec.is_saved ? (
                            <BookmarkCheck className="h-4 w-4 text-teal-600" aria-hidden="true" />
                          ) : (
                            <Bookmark className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>

                      <div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {rec.connection_label}
                        </span>
                        <h3 className="font-display text-lg font-bold text-slate-950 mt-0.5">
                          {rec.title}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1">
                          {rec.short_description}
                        </p>
                      </div>

                      <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 p-3 text-xs text-indigo-950">
                        <strong>Why explore this:</strong> {rec.why_explore}
                      </div>

                      <div className="space-y-1.5 text-xs text-slate-600">
                        <p>
                          <strong className="text-slate-900">Day-to-day:</strong>{" "}
                          {rec.what_they_do}
                        </p>
                        <p>
                          <strong className="text-slate-900">Eligibility:</strong>{" "}
                          {rec.eligibility_overview}
                        </p>
                        <p>
                          <strong className="text-slate-900">Challenge to know:</strong>{" "}
                          {rec.potential_challenges}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                      <Link
                        href={`/careers/${rec.id}`}
                        className="inline-flex items-center gap-1 text-sm font-bold text-slate-950 hover:text-indigo-700 no-underline"
                      >
                        <span>Full Pathway</span>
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
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
