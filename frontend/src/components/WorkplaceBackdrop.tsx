import React from "react";

export function getThemeStyles(theme: string) {
  switch (theme) {
    case "aerospace":
      return {
        gradient: "from-slate-950 via-slate-900 to-indigo-950",
        accent: "text-amber-300",
        pill: "bg-amber-400/15 text-amber-200 border-amber-400/30",
        ring: "border-indigo-500/40",
        button: "bg-amber-500 hover:bg-amber-400 text-slate-950",
      };
    case "neuroscience":
      return {
        gradient: "from-slate-950 via-teal-950 to-cyan-950",
        accent: "text-teal-300",
        pill: "bg-teal-400/15 text-teal-200 border-teal-400/30",
        ring: "border-teal-500/40",
        button: "bg-teal-400 hover:bg-teal-300 text-slate-950",
      };
    case "gamedev":
      return {
        gradient: "from-slate-950 via-violet-950 to-fuchsia-950",
        accent: "text-violet-300",
        pill: "bg-violet-400/15 text-violet-200 border-violet-400/30",
        ring: "border-violet-500/40",
        button: "bg-violet-400 hover:bg-violet-300 text-slate-950",
      };
    case "architecture":
      return {
        gradient: "from-stone-900 via-amber-950 to-stone-950",
        accent: "text-amber-200",
        pill: "bg-amber-200/15 text-amber-100 border-amber-300/30",
        ring: "border-amber-500/40",
        button: "bg-amber-300 hover:bg-amber-200 text-stone-950",
      };
    case "forensics":
    default:
      return {
        gradient: "from-slate-950 via-emerald-950 to-slate-900",
        accent: "text-emerald-300",
        pill: "bg-emerald-400/15 text-emerald-200 border-emerald-400/30",
        ring: "border-emerald-500/40",
        button: "bg-emerald-400 hover:bg-emerald-300 text-slate-950",
      };
  }
}

export function WorkplaceSvgIllustration({ theme }: { theme: string }) {
  if (theme === "aerospace") {
    return (
      <svg
        viewBox="0 0 360 180"
        aria-hidden="true"
        className="w-full h-full opacity-40"
      >
        <defs>
          <pattern id="aero-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#94a3b8" strokeWidth="0.5" strokeOpacity="0.35" />
          </pattern>
        </defs>
        <rect width="360" height="180" fill="url(#aero-grid)" />
        {/* Airfoil streamlines */}
        <path d="M 20 55 Q 150 30 340 60" fill="none" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="6 4" />
        <path d="M 20 88 Q 160 55 340 90" fill="none" stroke="#60a5fa" strokeWidth="1.5" />
        <path d="M 20 122 Q 160 115 340 125" fill="none" stroke="#60a5fa" strokeWidth="1.2" strokeDasharray="4 4" />
        {/* Wing profile & rocket silhouette */}
        <path d="M 95 92 Q 155 68 235 90 Q 170 98 95 92 Z" fill="#f59e0b" fillOpacity="0.35" stroke="#fbbf24" strokeWidth="2" />
        <circle cx="290" cy="45" r="24" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 3" />
      </svg>
    );
  }
  if (theme === "neuroscience") {
    return (
      <svg viewBox="0 0 360 180" aria-hidden="true" className="w-full h-full opacity-45">
        {/* EEG waveforms */}
        <path
          d="M 10 55 Q 35 25 60 55 T 110 55 T 160 40 T 210 65 T 260 50 T 310 55 T 350 55"
          fill="none"
          stroke="#2dd4bf"
          strokeWidth="2"
        />
        <path
          d="M 10 115 Q 40 135 70 115 T 130 115 T 190 95 T 250 125 T 310 110 T 350 115"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.6"
          strokeDasharray="5 3"
        />
        {/* Neural nodes */}
        {[
          [85, 85],
          [165, 65],
          [225, 105],
          [285, 72],
        ].map(([x, y], idx) => (
          <g key={idx}>
            <circle cx={x} cy={y} r="10" fill="#14b8a6" fillOpacity="0.25" stroke="#5eead4" strokeWidth="1.5" />
            <circle cx={x} cy={y} r="3" fill="#99f6e4" />
          </g>
        ))}
        <line x1="85" y1="85" x2="165" y2="65" stroke="#5eead4" strokeWidth="1" />
        <line x1="165" y1="65" x2="225" y2="105" stroke="#5eead4" strokeWidth="1" />
        <line x1="225" y1="105" x2="285" y2="72" stroke="#5eead4" strokeWidth="1" />
      </svg>
    );
  }
  if (theme === "gamedev") {
    return (
      <svg viewBox="0 0 360 180" aria-hidden="true" className="w-full h-full opacity-40">
        {/* Isometric 3D wireframe terrain & viewport */}
        <polygon points="180,25 290,75 180,125 70,75" fill="#8b5cf6" fillOpacity="0.18" stroke="#c4b5fd" strokeWidth="1.8" />
        <polygon points="180,45 250,75 180,105 110,75" fill="none" stroke="#a78bfa" strokeWidth="1.2" strokeDasharray="4 3" />
        <line x1="180" y1="25" x2="180" y2="155" stroke="#f472b6" strokeWidth="1.4" />
        <rect x="24" y="24" width="68" height="22" rx="6" fill="none" stroke="#34d399" strokeWidth="1.4" />
        <line x1="34" y1="35" x2="82" y2="35" stroke="#34d399" strokeWidth="2.5" />
      </svg>
    );
  }
  if (theme === "architecture") {
    return (
      <svg viewBox="0 0 360 180" aria-hidden="true" className="w-full h-full opacity-40">
        {/* Sun-path arc + jaali geometric pattern + structural grid */}
        <path d="M 40 140 A 140 110 0 0 1 320 140" fill="none" stroke="#fcd34d" strokeWidth="1.6" strokeDasharray="6 4" />
        <circle cx="265" cy="60" r="14" fill="#fbbf24" fillOpacity="0.45" stroke="#fde68a" strokeWidth="1.5" />
        <rect x="85" y="75" width="170" height="75" fill="none" stroke="#f59e0b" strokeWidth="1.8" />
        {[125, 165, 205].map((x) => (
          <line key={x} x1={x} y1="75" x2={x} y2="150" stroke="#fcd34d" strokeWidth="1.2" />
        ))}
        <line x1="85" y1="112" x2="255" y2="112" stroke="#fcd34d" strokeWidth="1" strokeDasharray="3 3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 360 180" aria-hidden="true" className="w-full h-full opacity-40">
      {/* Forensics log timeline & hash nodes */}
      <line x1="35" y1="90" x2="325" y2="90" stroke="#34d399" strokeWidth="2" />
      {[65, 145, 225, 295].map((x, idx) => (
        <g key={x}>
          <rect x={x - 16} y={idx % 2 === 0 ? 40 : 108} width="32" height="24" rx="5" fill="#10b981" fillOpacity="0.22" stroke="#6ee7b7" strokeWidth="1.5" />
          <line x1={x} y1="90" x2={x} y2={idx % 2 === 0 ? 64 : 108} stroke="#6ee7b7" strokeWidth="1.4" />
          <circle cx={x} cy="90" r="4.5" fill="#a7f3d0" />
        </g>
      ))}
    </svg>
  );
}
