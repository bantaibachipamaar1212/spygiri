"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  FileJson,
  RotateCcw,
  ShieldAlert,
  ShieldOff,
  Sparkles,
} from "lucide-react";

import type { LookupSuccessResponse } from "@/lib/types";
import JsonValue from "./json-value";

interface ResultCardProps {
  result: LookupSuccessResponse;
  onReset: () => void;
}

type CopyState = "idle" | "copied" | "failed";

function readString(source: Record<string, unknown>, key: string): string | null {
  const value = source[key];
  return typeof value === "string" && value.length > 0 ? value : null;
}

/** Best-effort legacy clipboard fallback for browsers without the async API. */
function legacyCopy(text: string): boolean {
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function ResultCard({ result, onReset }: ResultCardProps) {
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const [rawOpen, setRawOpen] = useState(false);
  const resetTimerRef = useRef<number | null>(null);
  const rawJsonId = useId();
  const resultTitleId = useId();

  const data = result.data as unknown as Record<string, unknown>;
  const lookupType = readString(data, "lookupType");
  const maskedQuery = readString(data, "maskedQuery");
  const status = readString(data, "status");

  const jsonText = JSON.stringify(result, null, 2);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    let copied = false;

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(jsonText);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      copied = legacyCopy(jsonText);
    }

    setCopyState(copied ? "copied" : "failed");

    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      setCopyState("idle");
    }, 2000);
  };

  return (
    <section
      aria-labelledby={resultTitleId}
      className="animate-fade-up mt-5 rounded-2xl border border-cyan-400/20 bg-gradient-to-b from-white/[0.07] to-white/[0.02] p-4 sm:p-6"
    >
      {/* Badges + reset */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-950">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            DEMO RESULT
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-amber-200">
            <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
            Not verified — demo
          </span>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      {/* Prominent synthetic-data notice */}
      <p className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-400/[0.08] px-3 py-2.5 text-xs leading-relaxed text-amber-100 sm:text-sm">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
        <span>
          <strong className="font-semibold uppercase tracking-wide">DEMO</strong> — Synthetic
          data — not a real verification. This result was generated locally by the built-in mock
          provider and does not describe any real person, number, bank, or account.
        </span>
      </p>

      {/* Concise summary */}
      <div className="mt-4">
        <h3
          id={resultTitleId}
          className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400"
        >
          Summary
        </h3>
        <p className="mt-1.5 break-words text-sm leading-relaxed text-slate-200 sm:text-base">
          {lookupType || maskedQuery || status ? (
            <>
              {lookupType ? (
                <>
                  Demo result for{" "}
                  <span className="font-semibold text-white">{lookupType}</span>
                  {maskedQuery || status ? " · " : ""}
                </>
              ) : null}
              {maskedQuery ? (
                <>
                  Query <span className="break-all font-mono text-cyan-200">{maskedQuery}</span>
                  {status ? " · " : ""}
                </>
              ) : null}
              {status ? (
                <>
                  Status <span className="break-all font-mono text-violet-200">{status}</span>
                </>
              ) : null}
            </>
          ) : (
            "Synthetic demo data returned by the built-in mock provider."
          )}
        </p>
      </div>

      {/* Every field returned by the backend, recursively rendered */}
      <div className="mt-5 border-t border-white/10 pt-5">
        <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
          All response fields
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Every field returned by <code className="font-mono text-slate-400">/api/lookup</code>{" "}
          is shown below, including nested objects and arrays.
        </p>
        <div className="mt-3">
          <JsonValue value={result} />
        </div>
      </div>

      {/* Raw JSON + copy */}
      <div className="mt-5 border-t border-white/10 pt-5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRawOpen((open) => !open)}
            aria-expanded={rawOpen}
            aria-controls={rawJsonId}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-white/20 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-ink sm:text-sm"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${rawOpen ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
            Raw JSON
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-3 py-2 text-xs font-semibold text-cyan-100 transition hover:border-cyan-300/50 hover:bg-cyan-400/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-ink sm:text-sm"
          >
            {copyState === "copied" ? (
              <>
                <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copy JSON
              </>
            )}
          </button>

          <span aria-live="polite" className="sr-only">
            {copyState === "copied"
              ? "JSON copied to clipboard."
              : copyState === "failed"
                ? "Copying failed."
                : ""}
          </span>
        </div>

        {copyState === "failed" ? (
          <p className="mt-2 text-xs text-rose-300">
            Could not access the clipboard. Open Raw JSON and copy manually.
          </p>
        ) : null}

        {/* Kept mounted so aria-controls always points at an existing element. */}
        <div
          id={rawJsonId}
          hidden={!rawOpen}
          className="mt-3 overflow-hidden rounded-xl border border-white/10 bg-black/40"
        >
          <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
            Raw response JSON (synthetic demo payload)
          </div>
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words p-3 font-mono text-[12px] leading-relaxed text-slate-300">
            {jsonText}
          </pre>
        </div>
      </div>
    </section>
  );
}