"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertCircle,
  ListChecks,
  Loader2,
  Phone,
  RotateCcw,
  Search,
  Sparkles,
  Wallet,
} from "lucide-react";

import { isNativeShell, waitDemoDelay } from "@/lib/demo-client";
import { runLocalDemoLookup } from "@/lib/mock-provider";
import type {
  LookupApiErrorResponse,
  LookupSuccessResponse,
  LookupTool,
} from "@/lib/types";
import { validateLookupInput } from "@/lib/validation";
import ResultCard from "./result-card";

interface ToolConfig {
  tabLabel: string;
  inputLabel: string;
  placeholder: string;
  example: string;
  helper: string;
  emptyMessage: string;
  inputMode: "tel" | "text";
}

const TOOL_CONFIG: Record<LookupTool, ToolConfig> = {
  num: {
    tabLabel: "Phone Number",
    inputLabel: "Phone number",
    placeholder: "0000000000 or +91 98765 43210",
    example: "0000000000",
    helper:
      "Demo validation only: 10 digits, with an optional +91 prefix. Spaces and hyphens are ignored. No number is ever looked up.",
    emptyMessage: "Please enter a phone number.",
    inputMode: "tel",
  },
  upi2info: {
    tabLabel: "UPI ID",
    inputLabel: "UPI ID",
    placeholder: "demo@mock",
    example: "demo@mock",
    helper:
      "Demo validation only: a name@bank style ID such as demo@mock. No bank or payment provider is contacted.",
    emptyMessage: "Please enter a UPI ID.",
    inputMode: "text",
  },
};

const TOOL_ORDER: LookupTool[] = ["num", "upi2info"];

type LookupStatus = "idle" | "loading" | "success" | "error";

function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "AbortError"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isErrorResponsePayload(value: unknown): value is LookupApiErrorResponse {
  return (
    isRecord(value) &&
    value.success === false &&
    isRecord(value.error) &&
    typeof value.error.message === "string"
  );
}

function isSuccessResponsePayload(value: unknown): value is LookupSuccessResponse {
  return isRecord(value) && value.success === true && isRecord(value.data);
}

export default function LookupApp() {
  const [tool, setTool] = useState<LookupTool>("num");
  const [input, setInput] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [status, setStatus] = useState<LookupStatus>("idle");
  const [result, setResult] = useState<LookupSuccessResponse | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [lastSubmission, setLastSubmission] = useState<{ tool: LookupTool; q: string } | null>(
    null,
  );
  const [announcement, setAnnouncement] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);
  const numTabRef = useRef<HTMLButtonElement>(null);
  const upiTabRef = useRef<HTMLButtonElement>(null);
  const requestSeqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const config = TOOL_CONFIG[tool];
  const isLoading = status === "loading";

  // Abort any in-flight request when the component unmounts.
  useEffect(() => {
    return () => {
      requestSeqRef.current += 1;
      abortRef.current?.abort();
    };
  }, []);

  /**
   * Runs a demo lookup against our own /api/lookup route.
   * Uses a sequence token + AbortController so responses from stale requests
   * (rapid tab changes or resubmissions) can never overwrite newer state.
   */
  const runLookup = useCallback(async (rawQuery: string, targetTool: LookupTool) => {
    const seq = requestSeqRef.current + 1;
    requestSeqRef.current = seq;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus("loading");
    setResult(null);
    setApiError(null);
    setFieldError(null);
    setAnnouncement("Searching demo data…");

    try {
      let payload: unknown = null;
      let nonJsonBody = false;
      let responseOk = true;
      let httpStatus: number | null = null;

      if (isNativeShell()) {
        // Inside the Android/iOS shell there is no Node.js server, so the same
        // validation + built-in mock provider run locally (still synthetic).
        await waitDemoDelay(controller.signal);
        const localResult = runLocalDemoLookup(targetTool, rawQuery);
        payload = localResult;
        responseOk = localResult.success === true;
      } else {
        const response = await fetch("/api/lookup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tool: targetTool, q: rawQuery }),
          signal: controller.signal,
          cache: "no-store",
        });

        responseOk = response.ok;
        httpStatus = response.status;

        // Parse the body as text first so non-JSON responses are handled cleanly.
        try {
          const text = await response.text();
          payload = text.length > 0 ? (JSON.parse(text) as unknown) : null;
        } catch {
          nonJsonBody = true;
        }
      }

      // Ignore stale responses.
      if (seq !== requestSeqRef.current) {
        return;
      }

      if (nonJsonBody || payload === null || typeof payload !== "object") {
        const message =
          "The server returned an unexpected response (not JSON). Please try again.";
        setStatus("error");
        setApiError(message);
        return;
      }

      if (!responseOk) {
        const message = isErrorResponsePayload(payload)
          ? payload.error.message
          : httpStatus !== null
            ? `The demo API responded with HTTP ${httpStatus}. Please try again.`
            : "The demo API responded with an error. Please try again.";
        setStatus("error");
        setApiError(message);
        return;
      }

      if (!isSuccessResponsePayload(payload)) {
        const message = "The demo API returned an unexpected response format. Please try again.";
        setStatus("error");
        setApiError(message);
        return;
      }

      setResult(payload);
      setStatus("success");
      setAnnouncement("Demo result ready. Synthetic data — not a real verification.");
    } catch (error) {
      // Aborted requests (tab switch, reset, new submit) are expected — ignore them.
      if (isAbortError(error)) {
        return;
      }
      if (seq !== requestSeqRef.current) {
        return;
      }

      const message =
        "Network error — could not reach /api/lookup. Check your connection and try again.";
      setStatus("error");
      setApiError(message);
      // The error card has role="alert", so the live region stays quiet here.
    }
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "loading") return;

    const trimmed = input.trim();
    const validation = validateLookupInput(tool, input);

    if (!validation.ok) {
      setFieldError(validation.message);
      setStatus("idle");
      setResult(null);
      setApiError(null);
      setLastSubmission(null);
      setAnnouncement(validation.message);
      return;
    }

    setFieldError(null);
    setLastSubmission({ tool, q: trimmed });
    void runLookup(trimmed, tool);
  };

  const handleReset = () => {
    requestSeqRef.current += 1;
    abortRef.current?.abort();

    setInput("");
    setFieldError(null);
    setApiError(null);
    setResult(null);
    setLastSubmission(null);
    setStatus("idle");
    setAnnouncement("Cleared. Enter a demo value to start again.");

    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 0);
  };

  const handleTabChange = (nextTool: LookupTool) => {
    if (nextTool === tool) return;

    // Invalidate any in-flight request and wipe previous output so stale data
    // can never appear after a rapid tab switch.
    requestSeqRef.current += 1;
    abortRef.current?.abort();

    setTool(nextTool);
    setInput("");
    setFieldError(null);
    setApiError(null);
    setResult(null);
    setLastSubmission(null);
    setStatus("idle");
    setAnnouncement(`Switched to ${TOOL_CONFIG[nextTool].tabLabel} demo mode.`);
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const { key } = event;
    if (key !== "ArrowLeft" && key !== "ArrowRight" && key !== "Home" && key !== "End") {
      return;
    }

    event.preventDefault();

    let nextTool: LookupTool;
    if (key === "Home") {
      nextTool = "num";
    } else if (key === "End") {
      nextTool = "upi2info";
    } else if (key === "ArrowRight") {
      nextTool = TOOL_ORDER[(TOOL_ORDER.indexOf(tool) + 1) % TOOL_ORDER.length];
    } else {
      nextTool =
        TOOL_ORDER[(TOOL_ORDER.indexOf(tool) - 1 + TOOL_ORDER.length) % TOOL_ORDER.length];
    }

    handleTabChange(nextTool);
    (nextTool === "num" ? numTabRef : upiTabRef).current?.focus();
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    setInput(event.target.value);
    if (fieldError) setFieldError(null);
  };

  const fillExample = () => {
    if (isLoading) return;
    setInput(config.example);
    setFieldError(null);
    inputRef.current?.focus();
  };

  const handleRetry = () => {
    if (status === "loading") return;

    const trimmed = input.trim();
    if (trimmed.length > 0) {
      const validation = validateLookupInput(tool, input);
      if (validation.ok) {
        setLastSubmission({ tool, q: trimmed });
        void runLookup(trimmed, tool);
        return;
      }
    }

    if (lastSubmission) {
      void runLookup(lastSubmission.q, lastSubmission.tool);
    }
  };

  const submitDisabled = isLoading || input.trim().length === 0;
  const showResetAction = result !== null || status === "error" || input.length > 0;
  const describedBy = fieldError ? "lookup-helper lookup-error" : "lookup-helper";

  return (
    <section
      aria-label="Demo lookup tool"
      className="mt-8 w-full rounded-3xl border border-white/10 bg-white/[0.04] p-4 shadow-2xl shadow-black/40 backdrop-blur-xl sm:mt-10 sm:p-6 md:p-8"
    >
      {/* Screen-reader announcer for status changes */}
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Lookup type"
        onKeyDown={handleTabKeyDown}
        className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-1.5"
      >
        {TOOL_ORDER.map((tabTool) => {
          const active = tool === tabTool;
          const Icon = tabTool === "num" ? Phone : Wallet;
          return (
            <button
              key={tabTool}
              ref={tabTool === "num" ? numTabRef : upiTabRef}
              type="button"
              role="tab"
              id={`lookup-tab-${tabTool}`}
              aria-selected={active}
              aria-controls="lookup-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => handleTabChange(tabTool)}
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-ink ${
                active
                  ? "bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 shadow-cyan-glow"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{TOOL_CONFIG[tabTool].tabLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Tab panel */}
      <div
        id="lookup-panel"
        role="tabpanel"
        aria-labelledby={`lookup-tab-${tool}`}
        className="mt-5"
      >
        <form onSubmit={handleSubmit} noValidate>
          <label
            htmlFor="lookup-input"
            className="block text-sm font-semibold tracking-wide text-slate-200"
          >
            {config.inputLabel}
          </label>

          <div className="relative mt-2">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
              {tool === "num" ? (
                <Phone className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Wallet className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <input
              ref={inputRef}
              id="lookup-input"
              name="lookup-input"
              type="text"
              inputMode={config.inputMode}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              value={input}
              onChange={handleInputChange}
              placeholder={config.placeholder}
              disabled={isLoading}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={describedBy}
              className={`w-full rounded-xl border bg-white/[0.05] py-3 pl-10 pr-4 text-base text-white placeholder:text-slate-500 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-ink disabled:cursor-not-allowed disabled:opacity-60 ${
                fieldError
                  ? "border-rose-400/60 focus-visible:border-rose-300 focus-visible:ring-rose-400"
                  : "border-white/10 hover:border-white/20 focus-visible:border-cyan-400/70 focus-visible:ring-cyan-400"
              }`}
            />
          </div>

          <p id="lookup-helper" className="mt-2 text-xs leading-relaxed text-slate-400">
            {config.helper}
          </p>

          {fieldError ? (
            <p
              id="lookup-error"
              role="alert"
              className="mt-2 flex items-start gap-1.5 text-sm font-medium text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{fieldError}</span>
            </p>
          ) : null}

          <div className="mt-3">
            <button
              type="button"
              onClick={fillExample}
              disabled={isLoading}
              className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-cyan-400/40 hover:bg-cyan-400/10 hover:text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-ink disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
              <span className="truncate">
                Fill example: <span className="font-mono">{config.example}</span>
              </span>
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              type="submit"
              disabled={submitDisabled}
              aria-busy={isLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-cyan-glow transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none sm:text-base"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Searching demo data…
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Run Demo Lookup
                </>
              )}
            </button>

            {showResetAction ? (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-slate-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-ink sm:text-base"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset / Clear
              </button>
            ) : null}
          </div>
        </form>

        {/* Result area */}
        <div className="mt-1" aria-busy={isLoading}>
          {isLoading ? (
            <div
              aria-hidden="true"
              className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-cyan-200">
                <Loader2 className="h-4 w-4 animate-spin" />
                Searching demo data…
              </div>
              <div className="mt-4 space-y-3">
                <div className="h-3 w-1/3 animate-pulse rounded-full bg-white/10" />
                <div className="h-3 w-full animate-pulse rounded-full bg-white/10" />
                <div className="h-3 w-2/3 animate-pulse rounded-full bg-white/10" />
                <div className="h-12 w-full animate-pulse rounded-xl bg-white/[0.06]" />
                <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                  <div className="h-16 animate-pulse rounded-xl bg-white/[0.06]" />
                  <div className="h-16 animate-pulse rounded-xl bg-white/[0.06]" />
                </div>
              </div>
            </div>
          ) : null}

          {!isLoading && status === "error" && apiError ? (
            <div
              role="alert"
              className="animate-fade-up mt-4 rounded-2xl border border-rose-400/30 bg-rose-500/10 p-4 sm:p-5"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-rose-100">Demo lookup failed</p>
                  <p className="mt-1 break-words text-sm leading-relaxed text-rose-200/90">
                    {apiError}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleRetry}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300/40 bg-rose-400/10 px-3.5 py-2 text-sm font-semibold text-rose-100 transition hover:border-rose-200/60 hover:bg-rose-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      Retry
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-sm font-semibold text-slate-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {!isLoading && status === "success" && result ? (
            <ResultCard key={result.requestId} result={result} onReset={handleReset} />
          ) : null}

          {!isLoading && status === "idle" && !result ? (
            <div className="mt-4 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-8 text-center sm:px-8 sm:py-10">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-cyan-400/15 to-violet-500/15 text-cyan-200">
                <ListChecks className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-sm font-semibold text-slate-100">No demo result yet</h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-400">
                Everything here is synthetic. Follow the steps below to see how the demo
                interface responds.
              </p>
              <ol className="mx-auto mt-4 max-w-md space-y-1.5 text-left text-sm text-slate-400">
                <li className="flex gap-2">
                  <span className="font-mono text-cyan-300">1.</span>
                  Pick <span className="font-medium text-slate-200">Phone Number</span> or{" "}
                  <span className="font-medium text-slate-200">UPI ID</span>.
                </li>
                <li className="flex gap-2">
                  <span className="font-mono text-cyan-300">2.</span>
                  Enter a sample value or tap the example button.
                </li>
                <li className="flex gap-2">
                  <span className="font-mono text-cyan-300">3.</span>
                  Submit and inspect the fully synthetic result and raw JSON.
                </li>
              </ol>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}