"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, Sparkles, UserCheck } from "lucide-react";
import { StudentProfile, useAuth } from "@/context/AuthContext";

const CLASS_OPTIONS: StudentProfile["current_class"][] = [
  "Class 9",
  "Class 10",
  "Class 11",
  "Class 12",
];

const STREAM_OPTIONS: StudentProfile["stream"][] = [
  "Undecided",
  "Science (PCM)",
  "Science (PCB)",
  "Science (PCMB)",
  "Commerce",
  "Humanities / Arts",
  "Vocational / Mixed",
];

const SUGGESTED_SUBJECTS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Computer Science",
  "Accountancy",
  "Economics",
  "Business Studies",
  "History",
  "Political Science",
  "Psychology",
  "English",
  "Visual Arts",
];

const SUGGESTED_HOBBIES = [
  "Coding / Building apps",
  "Solving puzzles & logic",
  "Sketching / Design",
  "Filmmaking / Photography",
  "Robotics / Electronics",
  "Debating / Writing",
  "Biology / Nature",
  "Finance / Business ideas",
  "Music / Audio",
  "Sports analytics / Gaming",
];

function toggleItem(list: string[], item: string): string[] {
  return list.includes(item)
    ? list.filter((i) => i !== item)
    : [...list, item];
}

export default function OnboardingPage() {
  const { user, profile, login, register, loginDemo, saveProfile } = useAuth();
  const router = useRouter();

  const [authMode, setAuthMode] = useState<"register" | "login">("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [consentAck, setConsentAck] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  // Profile form state
  const [currentClass, setCurrentClass] =
    useState<StudentProfile["current_class"]>("Class 10");
  const [stream, setStream] = useState<StudentProfile["stream"]>("Undecided");
  const [subjects, setSubjects] = useState<string[]>([
    "Mathematics",
    "Science",
    "English",
  ]);
  const [favouriteSubjects, setFavouriteSubjects] = useState<string[]>([]);
  const [leastFavouriteSubjects, setLeastFavouriteSubjects] = useState<
    string[]
  >([]);
  const [hobbies, setHobbies] = useState<string[]>([]);
  const [extracurricularText, setExtracurricularText] = useState("");
  const [existingAmbitions, setExistingAmbitions] = useState("");
  const [discoveryIntent, setDiscoveryIntent] =
    useState<StudentProfile["discovery_intent"]>("discover");
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setCurrentClass(profile.current_class || "Class 10");
    setStream(profile.stream || "Undecided");
    setSubjects(profile.subjects || []);
    setFavouriteSubjects(profile.favourite_subjects || []);
    setLeastFavouriteSubjects(profile.least_favourite_subjects || []);
    setHobbies(profile.hobbies || []);
    setExtracurricularText((profile.extracurriculars || []).join(", "));
    setExistingAmbitions(profile.existing_ambitions || "");
    setDiscoveryIntent(profile.discovery_intent || "discover");
  }, [profile]);

  const handleAuthSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthError("");
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      const firstInvalid = form.querySelector<HTMLElement>(":invalid");
      firstInvalid?.focus();
      return;
    }

    setAuthBusy(true);
    try {
      if (authMode === "register") {
        await register({
          name,
          email,
          password,
          parental_consent_ack: consentAck,
        });
      } else {
        await login(email, password);
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Authentication failed."
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleDemoPersona = async (
    persona:
      | "class10_undecided"
      | "class11_ambitious"
      | "class12_commerce"
      | "class9_explorative"
  ) => {
    setAuthError("");
    setAuthBusy(true);
    try {
      await loginDemo(persona);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Could not load demo profile."
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaveMessage("");
    setSaveError("");
    setSaving(true);

    const extracurriculars = extracurricularText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      await saveProfile({
        current_class: currentClass,
        educational_stage:
          currentClass === "Class 9" || currentClass === "Class 10"
            ? "Secondary (Classes 9-10)"
            : "Senior Secondary (Classes 11-12)",
        stream:
          currentClass === "Class 9" || currentClass === "Class 10"
            ? "Undecided"
            : stream,
        subjects,
        favourite_subjects: favouriteSubjects,
        least_favourite_subjects: leastFavouriteSubjects,
        hobbies,
        extracurriculars,
        existing_ambitions: existingAmbitions,
        discovery_intent: discoveryIntent,
        onboarding_completed: true,
        parental_consent_ack: profile?.parental_consent_ack ?? true,
      });
      setSaveMessage("Profile saved! Redirecting you to Career Discovery...");
      setTimeout(() => router.push("/discover"), 700);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Could not save profile."
      );
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 grid gap-8 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between gap-4 border-b border-stone-200 pb-4 mb-6">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-950">
                {authMode === "register"
                  ? "Create your student profile"
                  : "Welcome back to PATHFINDER"}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Start light—we only collect what helps personalize your career
                exploration.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAuthMode(authMode === "register" ? "login" : "register");
                setAuthError("");
              }}
              className="text-xs font-bold text-indigo-700 hover:underline shrink-0 cursor-pointer"
            >
              {authMode === "register"
                ? "Already registered? Sign in"
                : "New student? Register"}
            </button>
          </div>

          {authError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} noValidate className="space-y-5">
            {authMode === "register" && (
              <div>
                <label
                  htmlFor="student-name"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  Full name <span aria-hidden="true">*</span>
                </label>
                <input
                  id="student-name"
                  name="name"
                  type="text"
                  required
                  minLength={2}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pf-input"
                  placeholder="e.g., Ananya Rao"
                />
                <span className="pf-error-msg">
                  Please enter your name (at least 2 characters).
                </span>
              </div>
            )}

            <div>
              <label
                htmlFor="student-email"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
              >
                Email address <span aria-hidden="true">*</span>
              </label>
              <input
                id="student-email"
                name="email"
                type="email"
                required
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pf-input"
                placeholder="you@example.com"
              />
              <span className="pf-error-msg">
                Enter an email address in the format you@example.com.
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="student-password"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Password <span aria-hidden="true">*</span>
                </label>
                <button
                  type="button"
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  {showPassword ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Hide password
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Show password
                    </>
                  )}
                </button>
              </div>
              <input
                id="student-password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete={
                  authMode === "register" ? "new-password" : "current-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pf-input"
                placeholder="At least 6 characters"
              />
              <span className="pf-error-msg">
                Password must be at least 6 characters.
              </span>
            </div>

            {authMode === "register" && (
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 flex items-start gap-3">
                <input
                  id="parental-consent"
                  name="parental_consent_ack"
                  type="checkbox"
                  checked={consentAck}
                  onChange={(e) => setConsentAck(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-slate-900"
                />
                <label
                  htmlFor="parental-consent"
                  className="text-xs text-slate-600 leading-relaxed"
                >
                  I confirm I am exploring PATHFINDER for educational career
                  discovery (with parent/guardian awareness if under 18).
                  Personal profiles remain private.
                </label>
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full rounded-2xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              {authBusy
                ? "Please wait..."
                : authMode === "register"
                  ? "Create Account & Continue"
                  : "Sign In"}
            </button>
          </form>
        </section>

        <aside className="lg:col-span-5 rounded-3xl border border-amber-200 bg-amber-50/70 p-6 sm:p-8 space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-amber-900 border border-amber-200">
            <Sparkles className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
            Live Demo Personas
          </div>
          <h2 className="font-display text-xl font-bold text-slate-950">
            Jump straight in with a student persona
          </h2>
          <p className="text-sm text-slate-700">
            Evaluating PATHFINDER or presenting live? Pick any of the four PRD
            student personas to load a realistic academic profile instantly.
          </p>

          <div className="space-y-2.5">
            {[
              {
                id: "class10_undecided" as const,
                title: "Aarav · Class 10 (Undecided)",
                desc: "Likes Science & Math, unsure between PCM, PCB, or design.",
              },
              {
                id: "class11_ambitious" as const,
                title: "Diya · Class 11 (Science PCM)",
                desc: "Wants Aerospace Engineering, needs pathway & reality check.",
              },
              {
                id: "class12_commerce" as const,
                title: "Rohan · Class 12 (Commerce)",
                desc: "Considering CA, curious about Fintech & Business Analytics.",
              },
              {
                id: "class9_explorative" as const,
                title: "Meera · Class 9 (Explorative)",
                desc: "Enjoys Biology, Digital Art & Filmmaking.",
              },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                disabled={authBusy}
                onClick={() => handleDemoPersona(p.id)}
                className="w-full text-left rounded-2xl border border-amber-200/80 bg-white p-4 hover:border-amber-400 hover:shadow-sm transition cursor-pointer"
              >
                <div className="font-display text-sm font-bold text-slate-900">
                  {p.title}
                </div>
                <div className="text-xs text-slate-600 mt-0.5">{p.desc}</div>
              </button>
            ))}
          </div>
        </aside>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-10 shadow-sm space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
              Signed in as {user.name}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 mt-1">
              Your Academic &amp; Interest Profile
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Keep this light—you can update your subjects, hobbies, or goals
              anytime.
            </p>
          </div>
        </div>

        {saveMessage && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900"
          >
            <CheckCircle2 className="h-4 w-4 text-teal-600" aria-hidden="true" />
            {saveMessage}
          </div>
        )}
        {saveError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {saveError}
          </div>
        )}

        <form onSubmit={handleProfileSubmit} className="space-y-8">
          <fieldset className="space-y-3">
            <legend className="text-sm font-bold text-slate-900">
              1. Which class are you currently studying in?
            </legend>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {CLASS_OPTIONS.map((cls) => (
                <label
                  key={cls}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold cursor-pointer transition ${
                    currentClass === cls
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-stone-300 bg-white text-slate-700 hover:bg-stone-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="current_class"
                    value={cls}
                    checked={currentClass === cls}
                    onChange={() => setCurrentClass(cls)}
                    className="sr-only"
                  />
                  {cls}
                </label>
              ))}
            </div>
          </fieldset>

          {(currentClass === "Class 11" || currentClass === "Class 12") && (
            <fieldset className="space-y-3">
              <legend className="text-sm font-bold text-slate-900">
                2. Academic Stream (Classes 11–12)
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {STREAM_OPTIONS.map((st) => (
                  <label
                    key={st}
                    className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium cursor-pointer ${
                      stream === st
                        ? "border-indigo-600 bg-indigo-50 text-indigo-950 font-semibold"
                        : "border-stone-300 bg-white text-slate-700 hover:bg-stone-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="stream"
                      value={st}
                      checked={stream === st}
                      onChange={() => setStream(st)}
                      className="accent-indigo-600"
                    />
                    {st}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset className="space-y-3">
            <legend className="text-sm font-bold text-slate-900">
              Where are you in your exploration right now?
            </legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  id: "discover" as const,
                  title: "Open to discovering",
                  desc: "I want to see careers I haven't considered yet.",
                },
                {
                  id: "multiple_interests" as const,
                  title: "Multiple interests",
                  desc: "I enjoy different things and want help connecting them.",
                },
                {
                  id: "specific_career" as const,
                  title: "Have an ambition in mind",
                  desc: "I want to explore pathways + related alternatives.",
                },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={`rounded-2xl border p-4 cursor-pointer transition ${
                    discoveryIntent === opt.id
                      ? "border-slate-900 bg-stone-50 shadow-xs"
                      : "border-stone-200 bg-white hover:bg-stone-50"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="discovery_intent"
                      value={opt.id}
                      checked={discoveryIntent === opt.id}
                      onChange={() => setDiscoveryIntent(opt.id)}
                      className="accent-slate-900"
                    />
                    <span className="text-sm font-bold text-slate-900">
                      {opt.title}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{opt.desc}</p>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="text-sm font-bold text-slate-900">
              Subjects you currently take or enjoy (optional)
            </legend>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_SUBJECTS.map((subj) => {
                const active = favouriteSubjects.includes(subj);
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => {
                      setFavouriteSubjects((prev) => toggleItem(prev, subj));
                      if (!subjects.includes(subj)) {
                        setSubjects((prev) => [...prev, subj]);
                      }
                    }}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? "border-teal-600 bg-teal-600 text-white"
                        : "border-stone-300 bg-white text-slate-700 hover:bg-stone-100"
                    }`}
                  >
                    {active ? `★ ${subj}` : subj}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-500">
              Tap subjects you particularly enjoy (marked with ★).
            </p>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="text-sm font-bold text-slate-900">
              Hobbies &amp; things you like doing outside class (optional)
            </legend>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_HOBBIES.map((h) => {
                const active = hobbies.includes(h);
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setHobbies((prev) => toggleItem(prev, h))}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? "border-amber-600 bg-amber-500 text-white"
                        : "border-stone-300 bg-white text-slate-700 hover:bg-stone-100"
                    }`}
                  >
                    {h}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="extracurriculars"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
              >
                Clubs or extracurriculars (optional)
              </label>
              <input
                id="extracurriculars"
                name="extracurriculars"
                type="text"
                value={extracurricularText}
                onChange={(e) => setExtracurricularText(e.target.value)}
                className="pf-input"
                placeholder="e.g., Quiz Club, Robotics, Theatre"
              />
            </div>

            <div>
              <label
                htmlFor="existing-ambitions"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
              >
                Any career you&apos;ve been thinking about? (optional)
              </label>
              <input
                id="existing-ambitions"
                name="existing_ambitions"
                type="text"
                value={existingAmbitions}
                onChange={(e) => setExistingAmbitions(e.target.value)}
                className="pf-input"
                placeholder="e.g., Aerospace Engineer, UX Designer, or Undecided"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-stone-200">
            <p className="text-xs text-slate-500">
              Next step: A short interactive AI conversation &amp; scenario
              check.
            </p>
            <button
              type="submit"
              disabled={saving}
              className="rounded-2xl bg-slate-900 px-7 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              {saving ? "Saving Profile..." : "Save & Start Discovery"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
