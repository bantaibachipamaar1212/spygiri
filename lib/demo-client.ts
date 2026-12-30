import { Capacitor } from "@capacitor/core";

import { demoProcessingDelayMs } from "./mock-provider";

/**
 * True when the app is running inside the Capacitor Android/iOS WebView.
 * On the web (Next.js server), this is always false and /api/lookup is used.
 */
export function isNativeShell(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/**
 * Abortable version of the simulated 400–700 ms processing delay, so tab
 * switches, resets, and resubmissions cancel immediately.
 */
export function waitDemoDelay(signal?: AbortSignal): Promise<void> {
  const delayMs = demoProcessingDelayMs();

  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };

    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, delayMs);

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
