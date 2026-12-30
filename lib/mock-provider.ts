import type {
  LookupApiResponse,
  LookupMetadata,
  LookupSuccessResponse,
  LookupTool,
  NumberSampleProfile,
  UpiSampleProfile,
} from "./types";
import { maskIdentifier, validateLookupInput } from "./validation";

/**
 * Built-in synthetic mock provider.
 *
 * SECURITY / SAFETY NOTES
 * - This module never performs network I/O. It does not call, embed, proxy, or
 *   reference any third-party phone-number, telecom, UPI, banking, or OSINT
 *   service. There are no upstream URLs and no API keys anywhere in this file.
 * - Every value returned below is obviously fictional and hardcoded: "Demo
 *   User", "Mock Telecom", "Test Region", "Example Bank", "Synthetic Sample".
 * - Nothing here represents a real person, number, bank, or account, and no
 *   result can ever be described as verified.
 * - The submitted identifier is masked before it appears in any response.
 */

export const SYNTHETIC_NOTICE = "Synthetic data — not a real verification";
export const MOCK_PROVIDER_SOURCE = "Built-in mock provider";

export const NUMBER_SAMPLE_PROFILE: NumberSampleProfile = {
  displayName: "Demo User",
  carrier: "Mock Telecom",
  region: "Test Region",
  numberType: "Synthetic Sample",
};

export const UPI_SAMPLE_PROFILE: UpiSampleProfile = {
  displayName: "Demo User",
  bankName: "Example Bank",
  accountStatus: "Synthetic Sample",
};

const NUMBER_SIGNALS = [
  "No telecom lookup performed",
  "No identity or ownership check performed",
];

const UPI_SIGNALS = [
  "No bank lookup performed",
  "No payment or account check performed",
];

function buildMetadata(tool: LookupTool): LookupMetadata {
  return {
    synthetic: true,
    verified: false,
    source: MOCK_PROVIDER_SOURCE,
    notice: SYNTHETIC_NOTICE,
    externalProvider: null,
    demoSampleVersion: 1,
    sampleSignals: tool === "num" ? [...NUMBER_SIGNALS] : [...UPI_SIGNALS],
  };
}

function createRequestId(): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.randomUUID === "function") {
    return `demo-${cryptoApi.randomUUID()}`;
  }
  // Defensive fallback for environments without Web Crypto.
  return `demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Returns the full synthetic success payload for a validated lookup.
 * `maskedQuery` is derived from the normalised value; the raw value is never
 * included in the response.
 */
export function getMockLookupResponse(
  tool: LookupTool,
  normalizedQuery: string,
): LookupSuccessResponse {
  const maskedQuery = maskIdentifier(tool, normalizedQuery);

  return {
    success: true,
    demo: true,
    data: {
      lookupType: tool === "num" ? "Phone Number" : "UPI ID",
      maskedQuery,
      status: "demo_success",
      sampleProfile: tool === "num" ? { ...NUMBER_SAMPLE_PROFILE } : { ...UPI_SAMPLE_PROFILE },
      metadata: buildMetadata(tool),
    },
    requestId: createRequestId(),
    generatedAt: new Date().toISOString(),
  };
}

/** Simulated processing window: 400–700 ms so loading states are visible. */
export function demoProcessingDelayMs(): number {
  return 400 + Math.floor(Math.random() * 301);
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Async entry point used by the API route: waits out the simulated processing
 * delay, then returns the synthetic payload.
 */
export async function runMockLookup(
  tool: LookupTool,
  normalizedQuery: string,
): Promise<LookupSuccessResponse> {
  await sleep(demoProcessingDelayMs());
  return getMockLookupResponse(tool, normalizedQuery);
}

/**
 * Local entry point used by the Capacitor Android/iOS shell (lib/demo-client.ts).
 * The mobile WebView has no Node.js server, so the same validation + mock
 * provider run locally. Still 100% synthetic and masked — no network I/O.
 */
export function runLocalDemoLookup(tool: LookupTool, rawQuery: string): LookupApiResponse {
  const validation = validateLookupInput(tool, rawQuery);

  if (!validation.ok) {
    return {
      success: false,
      demo: true,
      error: { code: validation.code, message: validation.message },
    };
  }

  return getMockLookupResponse(validation.tool, validation.query);
}
