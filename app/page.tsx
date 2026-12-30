import { FlaskConical, ShieldAlert, Sparkles } from "lucide-react";

import LookupApp from "@/components/lookup-app";

export default function HomePage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden">
      {/* Subtle cyan + violet radial glows */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-32 -top-40 h-[28rem] w-[28rem] rounded-full bg-cyan-500/20 blur-[120px]" />
        <div className="absolute -right-32 top-1/4 h-[30rem] w-[30rem] rounded-full bg-violet-600/20 blur-[130px]" />
        <div className="absolute bottom-[-12rem] left-1/3 h-[24rem] w-[24rem] rounded-full bg-sky-500/10 blur-[120px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(15,23,42,0.35),transparent_65%)]" />
      </div>

      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 py-8 sm:px-6 sm:py-12">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-br from-cyan-400/20 to-violet-500/20 text-cyan-200 shadow-cyan-glow">
              <FlaskConical className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-semibold tracking-tight text-white">Lookup Lab</span>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-amber-200">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            DEMO • SYNTHETIC DATA
          </span>
        </header>

        <main className="flex flex-1 flex-col">
          {/* Hero */}
          <section className="mt-10 text-center sm:mt-14">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-300">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              UI/UX demo · No real lookups
            </p>

            <h1 className="mt-4 text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl md:text-5xl">
              Number &amp; UPI Lookup <span className="text-gradient">Demo</span>
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-pretty text-sm leading-relaxed text-slate-300 sm:text-base">
              Explore a polished lookup interface using synthetic results. No real identity or
              banking checks are performed.
            </p>
          </section>

          {/* Main lookup card + result area (client component) */}
          <LookupApp />

          {/* Footer disclaimer */}
          <footer className="mt-12 border-t border-white/10 pt-6 text-center text-xs leading-relaxed text-slate-400 sm:text-sm">
            <p className="mx-auto max-w-xl">
              Demo interface powered entirely by synthetic data. No real phone, UPI, identity, or
              bank verification is performed.
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}