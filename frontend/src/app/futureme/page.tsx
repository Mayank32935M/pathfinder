"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Camera,
  CheckCircle2,
  Download,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  VideoOff,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest, resolveBackendAssetUrl } from "@/lib/api";

interface SceneOption {
  id: string;
  label: string;
  prompt_hint: string;
}

interface ProfessionOption {
  id: string;
  title: string;
  category: string;
  short_description: string;
  scenes: SceneOption[];
  featured: boolean;
}

interface FutureMeGeneration {
  id: string;
  career_id: string;
  profession_name: string;
  setting_label: string;
  prompt_used: string;
  source_image_url: string;
  generated_image_url: string;
  consent_given: boolean;
  saved: boolean;
  created_at: string;
  disclaimer: string;
}

export default function FutureMePage() {
  const { user, loginDemo } = useAuth();

  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);
  const [imageModel, setImageModel] = useState<string>("gemini-3.1-flash-image");
  const [professions, setProfessions] = useState<ProfessionOption[]>([]);
  const [selectedCareerId, setSelectedCareerId] = useState("aerospace-engineer");
  const [selectedSceneId, setSelectedSceneId] = useState<string>("");
  const [customNote, setCustomNote] = useState("");
  const [promptPreview, setPromptPreview] = useState("");
  const [showPrompt, setShowPrompt] = useState(false);

  const [inputMode, setInputMode] = useState<"upload" | "camera">("upload");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string>("");
  const [consentGiven, setConsentGiven] = useState(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [generating, setGenerating] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const [activeGeneration, setActiveGeneration] =
    useState<FutureMeGeneration | null>(null);
  const [history, setHistory] = useState<FutureMeGeneration[]>([]);

  const selectedProfession = professions.find(
    (p) => p.id === selectedCareerId
  );

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  useEffect(() => {
    if (photoPreviewUrl && photoPreviewUrl.startsWith("blob:")) {
      return () => URL.revokeObjectURL(photoPreviewUrl);
    }
  }, [photoPreviewUrl]);

  useEffect(() => {
    void (async () => {
      try {
        const health = await apiRequest<{
          gemini_configured: boolean;
          models: { image: string };
        }>("/api/health");
        setGeminiConfigured(health.gemini_configured);
        setImageModel(health.models?.image || "gemini-3.1-flash-image");
      } catch {
        setGeminiConfigured(false);
      }

      try {
        const data = await apiRequest<{ professions: ProfessionOption[] }>(
          "/api/futureme/professions"
        );
        setProfessions(data.professions);
        const initial =
          data.professions.find((p) => p.id === "aerospace-engineer") ||
          data.professions[0];
        if (initial) {
          setSelectedCareerId(initial.id);
          setSelectedSceneId(initial.scenes?.[0]?.id || "");
        }
      } catch {
        // handled by UI state
      }
    })();
  }, []);

  const loadHistory = useCallback(async () => {
    if (!user) {
      setHistory([]);
      return;
    }
    try {
      const data = await apiRequest<{ generations: FutureMeGeneration[] }>(
        "/api/futureme"
      );
      setHistory(data.generations);
      if (data.generations.length > 0 && !activeGeneration) {
        setActiveGeneration(data.generations[0]);
      }
    } catch {
      // ignore initial load error
    }
  }, [user, activeGeneration]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    if (!selectedCareerId) return;
    const params = new URLSearchParams({ career_id: selectedCareerId });
    if (selectedSceneId) params.set("scene_id", selectedSceneId);
    if (customNote.trim()) params.set("custom_note", customNote.trim());
    void apiRequest<{ prompt: string }>(
      `/api/futureme/prompt-preview?${params.toString()}`
    )
      .then((res) => setPromptPreview(res.prompt))
      .catch(() => {});
  }, [selectedCareerId, selectedSceneId, customNote]);

  const handleProfessionChange = (careerId: string) => {
    setSelectedCareerId(careerId);
    const prof = professions.find((p) => p.id === careerId);
    setSelectedSceneId(prof?.scenes?.[0]?.id || "");
  };

  const startCamera = async () => {
    setCameraError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      setCameraError(
        err instanceof Error
          ? `Camera unavailable: ${err.message}. You can upload a photo instead.`
          : "Camera permission denied or unavailable. Please upload a photo instead."
      );
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 720;
    canvas.height = video.videoHeight || 960;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], "selfie-capture.jpg", {
          type: "image/jpeg",
        });
        setPhotoFile(file);
        setPhotoPreviewUrl(URL.createObjectURL(file));
        stopCamera();
        setInputMode("upload");
      },
      "image/jpeg",
      0.92
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg("");
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");

    if (!user) {
      setErrorMsg("Please sign in or launch a Demo Student profile first.");
      return;
    }
    if (!photoFile) {
      setErrorMsg("Please capture a selfie or upload a clear portrait photo.");
      return;
    }
    if (!consentGiven) {
      setErrorMsg(
        "Please check the consent box confirming permission to process your photo."
      );
      return;
    }

    setGenerating(true);
    try {
      const formData = new FormData();
      formData.append("image", photoFile);
      formData.append("career_id", selectedCareerId);
      if (selectedSceneId) formData.append("scene_id", selectedSceneId);
      formData.append("custom_note", customNote);
      formData.append("consent_given", "true");

      const res = await apiRequest<{ generation: FutureMeGeneration }>(
        "/api/futureme/generate",
        {
          method: "POST",
          body: formData,
        }
      );
      setActiveGeneration(res.generation);
      setHistory((prev) => [res.generation, ...prev]);
      setStatusMsg(
        `Generated your ${res.generation.profession_name} visualization!`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Image generation failed. Please try again."
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerate = async () => {
    if (!activeGeneration) return;
    setErrorMsg("");
    setStatusMsg("");
    setRegenerating(true);
    try {
      const res = await apiRequest<{ generation: FutureMeGeneration }>(
        `/api/futureme/${activeGeneration.id}/regenerate`,
        {
          method: "POST",
          body: JSON.stringify({
            career_id: selectedCareerId,
            scene_id: selectedSceneId || null,
            custom_note: customNote,
          }),
        }
      );
      setActiveGeneration(res.generation);
      setHistory((prev) => [res.generation, ...prev]);
      setStatusMsg(
        `Regenerated your ${res.generation.profession_name} portrait!`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not regenerate portrait."
      );
    } finally {
      setRegenerating(false);
    }
  };

  const handleToggleSave = async (gen: FutureMeGeneration) => {
    try {
      const res = await apiRequest<{ generation: FutureMeGeneration }>(
        `/api/futureme/${gen.id}/save`,
        {
          method: "POST",
          body: JSON.stringify({ saved: !gen.saved }),
        }
      );
      setHistory((prev) =>
        prev.map((item) => (item.id === gen.id ? res.generation : item))
      );
      if (activeGeneration?.id === gen.id) {
        setActiveGeneration(res.generation);
      }
      setStatusMsg(
        res.generation.saved
          ? "Saved portrait to My Space!"
          : "Removed portrait from saved collection."
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save update failed.");
    }
  };

  const handleDelete = async (gen: FutureMeGeneration) => {
    try {
      await apiRequest(`/api/futureme/${gen.id}`, { method: "DELETE" });
      const remaining = history.filter((item) => item.id !== gen.id);
      setHistory(remaining);
      if (activeGeneration?.id === gen.id) {
        setActiveGeneration(remaining[0] || null);
      }
      setStatusMsg("Deleted portrait and source image data.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const featuredProfessions = professions.filter((p) => p.featured);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-900">
            <Sparkles className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
            FutureMe AI Studio · {imageModel}
          </div>
          <h1 className="section-heading font-bold text-slate-950">
            See yourself in your future profession
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
            Take a quick selfie or upload a clear front-facing photo, pick any
            career from the PATHFINDER library, and generate an AI visualization
            preserving your likeness.
          </p>
        </div>

        {!user && (
          <button
            type="button"
            onClick={() => void loginDemo("class10_undecided")}
            className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 shrink-0 cursor-pointer"
          >
            Quick Sign-In (Demo Student)
          </button>
        )}
      </div>

      {geminiConfigured === false && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-950"
        >
          <AlertTriangle
            className="h-5 w-5 text-amber-600 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <strong className="font-bold">
              Backend Gemini API key not detected:
            </strong>{" "}
            Set <code className="font-mono bg-white px-1.5 py-0.5 rounded">GEMINI_API_KEY</code>{" "}
            in <code className="font-mono bg-white px-1.5 py-0.5 rounded">backend/.env</code>{" "}
            and restart the backend server to run live FutureMe image generation.
            PATHFINDER never simulates or mocks image generation results.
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

      {statusMsg && (
        <div
          role="status"
          className="rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900 flex items-center gap-2"
        >
          <CheckCircle2 className="h-4 w-4 text-teal-600" aria-hidden="true" />
          {statusMsg}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-6"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">
                1. Your reference photo
              </h2>
              <div className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setInputMode("upload");
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 cursor-pointer ${
                    inputMode === "upload"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Upload
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInputMode("camera");
                    void startCamera();
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 cursor-pointer ${
                    inputMode === "camera"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  Camera
                </button>
              </div>
            </div>

            {inputMode === "camera" ? (
              <div className="space-y-3">
                {cameraError ? (
                  <div className="rounded-2xl border border-stone-200 bg-stone-50 p-6 text-center space-y-2">
                    <VideoOff className="h-7 w-7 mx-auto text-slate-400" aria-hidden="true" />
                    <p className="text-xs text-slate-600">{cameraError}</p>
                  </div>
                ) : (
                  <div className="relative overflow-hidden rounded-2xl border border-stone-200 bg-slate-950 aspect-[3/4] max-h-80 mx-auto">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-full w-full object-cover scale-x-[-1]"
                    />
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!cameraActive}
                    onClick={captureFromCamera}
                    className="flex-1 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-600 disabled:opacity-50 cursor-pointer"
                  >
                    Capture Selfie
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      setInputMode("upload");
                    }}
                    className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-stone-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <label
                  htmlFor="futureme-photo-upload"
                  className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50/70 p-5 text-center cursor-pointer hover:border-amber-400 hover:bg-amber-50/30 transition"
                >
                  {photoPreviewUrl ? (
                    <div className="space-y-2">
                      <img
                        src={photoPreviewUrl}
                        alt="Uploaded reference portrait"
                        className="mx-auto h-44 w-36 rounded-xl object-cover border border-stone-200 shadow-xs"
                      />
                      <span className="block text-xs font-semibold text-indigo-700">
                        Photo ready — click to replace
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-1.5 py-4">
                      <Upload className="h-7 w-7 mx-auto text-slate-400" aria-hidden="true" />
                      <span className="block text-sm font-semibold text-slate-800">
                        Choose a clear portrait photo
                      </span>
                      <span className="block text-xs text-slate-500">
                        JPEG, PNG, or WebP · Well-lit front view works best
                      </span>
                    </div>
                  )}
                  <input
                    id="futureme-photo-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-base font-bold text-slate-900">
              2. Pick a profession &amp; setting
            </h2>

            <div className="flex flex-wrap gap-1.5">
              {featuredProfessions.slice(0, 8).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleProfessionChange(p.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                    selectedCareerId === p.id
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-stone-300 bg-white text-slate-700 hover:bg-stone-100"
                  }`}
                >
                  {p.title}
                </button>
              ))}
            </div>

            <div>
              <label
                htmlFor="profession-select"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Or browse all {professions.length || 20} careers in library
              </label>
              <select
                id="profession-select"
                value={selectedCareerId}
                onChange={(e) => handleProfessionChange(e.target.value)}
                className="pf-input"
              >
                {professions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.category})
                  </option>
                ))}
              </select>
            </div>

            {selectedProfession && selectedProfession.scenes.length > 0 && (
              <div>
                <label
                  htmlFor="scene-select"
                  className="block text-xs font-semibold text-slate-600 mb-1"
                >
                  Visual setting
                </label>
                <select
                  id="scene-select"
                  value={selectedSceneId}
                  onChange={(e) => setSelectedSceneId(e.target.value)}
                  className="pf-input"
                >
                  {selectedProfession.scenes.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label
                htmlFor="custom-note"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Optional setting detail
              </label>
              <input
                id="custom-note"
                type="text"
                maxLength={180}
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                className="pf-input"
                placeholder="e.g., holding a satellite blueprint, morning sunlight"
              />
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowPrompt((prev) => !prev)}
                className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
              >
                {showPrompt
                  ? "Hide generated prompt preview"
                  : "Inspect profession-specific AI prompt"}
              </button>
              {showPrompt && promptPreview && (
                <p className="mt-2 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs text-slate-600 leading-relaxed">
                  {promptPreview}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-4 border-t border-stone-200 pt-4">
            <div className="flex items-start gap-2.5 rounded-xl bg-stone-50 p-3 border border-stone-200">
              <input
                id="futureme-consent"
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-slate-900"
              />
              <label
                htmlFor="futureme-consent"
                className="text-xs text-slate-600 leading-relaxed"
              >
                I consent to using this photo solely to generate a fictional
                FutureMe career visualization. Images are not used to train AI
                models and can be deleted anytime.
              </label>
            </div>

            <button
              type="submit"
              disabled={generating || !user}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>
                {generating
                  ? "Generating FutureMe Portrait..."
                  : "Generate FutureMe Portrait"}
              </span>
            </button>
          </div>
        </form>

        <div className="lg:col-span-7 rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-950">
                {activeGeneration
                  ? `${activeGeneration.profession_name} Visualization`
                  : "Your FutureMe Portrait Stage"}
              </h2>
              {activeGeneration && (
                <p className="text-xs text-slate-500">
                  Setting: {activeGeneration.setting_label}
                </p>
              )}
            </div>

            {activeGeneration && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={regenerating}
                  onClick={handleRegenerate}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-stone-50 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${regenerating ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  <span>{regenerating ? "Regenerating..." : "Regenerate"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleToggleSave(activeGeneration)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                    activeGeneration.saved
                      ? "border-teal-600 bg-teal-50 text-teal-900"
                      : "border-stone-300 bg-white text-slate-800 hover:bg-stone-50"
                  }`}
                >
                  {activeGeneration.saved ? (
                    <BookmarkCheck className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                  ) : (
                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{activeGeneration.saved ? "Saved" : "Save"}</span>
                </button>

                <a
                  href={resolveBackendAssetUrl(
                    activeGeneration.generated_image_url
                  )}
                  download={`futureme-${activeGeneration.career_id}.png`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-stone-50 no-underline"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download</span>
                </a>

                <button
                  type="button"
                  onClick={() => void handleDelete(activeGeneration)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>

          {generating || regenerating ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-10 text-center aspect-[4/3] flex flex-col items-center justify-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center animate-pulse">
                <Sparkles className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="font-display font-bold text-slate-900">
                  Creating your {selectedProfession?.title || "FutureMe"} portrait...
                </p>
                <p className="text-xs text-slate-600 max-w-sm">
                  Sending your reference image and profession prompt securely to{" "}
                  {imageModel} on the backend. This typically takes 8–20 seconds.
                </p>
              </div>
            </div>
          ) : activeGeneration ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-12 items-start">
                {activeGeneration.source_image_url && (
                  <div className="sm:col-span-4 space-y-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Reference Photo
                    </span>
                    <div className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-100 aspect-[3/4]">
                      <img
                        src={resolveBackendAssetUrl(
                          activeGeneration.source_image_url
                        )}
                        alt="Reference student portrait"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                )}

                <div
                  className={
                    activeGeneration.source_image_url
                      ? "sm:col-span-8 space-y-1.5"
                      : "sm:col-span-12 space-y-1.5"
                  }
                >
                  <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                    FutureMe Visualization · {activeGeneration.profession_name}
                  </span>
                  <div className="overflow-hidden rounded-2xl border border-amber-200 bg-stone-100 aspect-[3/4]">
                    <img
                      src={resolveBackendAssetUrl(
                        activeGeneration.generated_image_url
                      )}
                      alt={`AI visualization as ${activeGeneration.profession_name}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs text-slate-600">
                <span>{activeGeneration.disclaimer}</span>
                <Link
                  href={`/careers/${activeGeneration.career_id}`}
                  className="font-bold text-indigo-700 hover:underline shrink-0"
                >
                  Explore {activeGeneration.profession_name} Pathway →
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50/70 p-12 text-center aspect-[4/3] flex flex-col items-center justify-center gap-3">
              <Sparkles className="h-8 w-8 text-amber-500" aria-hidden="true" />
              <p className="font-display text-base font-bold text-slate-900">
                Ready when you are
              </p>
              <p className="text-xs text-slate-600 max-w-md">
                Upload a photo or capture a selfie on the left, choose any
                profession, and click Generate. You can try multiple careers
                with the same photo or regenerate anytime.
              </p>
            </div>
          )}
        </div>
      </div>

      {history.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-950">
            Your Recent FutureMe Portraits ({history.length})
          </h2>
          <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {history.map((item) => (
              <div
                key={item.id}
                className={`rounded-2xl border bg-white p-2.5 shadow-xs space-y-2 transition ${
                  activeGeneration?.id === item.id
                    ? "border-slate-900 ring-2 ring-slate-900/10"
                    : "border-stone-200"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveGeneration(item)}
                  className="block w-full overflow-hidden rounded-xl aspect-[3/4] bg-stone-100 cursor-pointer"
                >
                  <img
                    src={resolveBackendAssetUrl(item.generated_image_url)}
                    alt={item.profession_name}
                    className="h-full w-full object-cover"
                  />
                </button>
                <div className="flex items-center justify-between gap-1 px-1">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {item.profession_name}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {item.setting_label}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleToggleSave(item)}
                    aria-label={item.saved ? "Unsave portrait" : "Save portrait"}
                    className="p-1 text-slate-500 hover:text-teal-700 cursor-pointer"
                  >
                    {item.saved ? (
                      <BookmarkCheck className="h-4 w-4 text-teal-600" aria-hidden="true" />
                    ) : (
                      <Bookmark className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
