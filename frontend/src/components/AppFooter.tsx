import Link from "next/link";
import { Compass } from "lucide-react";

export function AppFooter() {
  return (
    <footer className="border-t border-stone-200 bg-white/80 mt-16">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 text-slate-800">
          <Compass className="h-5 w-5 text-amber-600" aria-hidden="true" />
          <span className="font-display font-bold">PATHFINDER</span>
          <span className="text-sm text-slate-500">
            — Discover before you decide.
          </span>
        </div>
        <p className="text-xs text-slate-500 max-w-xl">
          Built for Class 9–12 students in India. Career guidance is exploratory;
          verify final entrance eligibility with official NTA, UGC, AICTE, and
          university bulletins.
        </p>
        <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-600">
          <Link href="/careerverse" className="hover:text-slate-900">
            CareerVerse
          </Link>
          <Link href="/career-dna" className="hover:text-slate-900">
            Career DNA
          </Link>
          <Link href="/constellation" className="hover:text-slate-900">
            Constellation
          </Link>
          <Link href="/explore" className="hover:text-slate-900">
            Careers
          </Link>
          <Link href="/stream-advisor" className="hover:text-slate-900">
            Stream Advisor
          </Link>
        </div>
      </div>
    </footer>
  );
}
