import { NextResponse } from "next/server";

import { runMockLookup } from "@/lib/mock-provider";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import type { LookupApiErrorResponse, LookupSuccessResponse } from "@/lib/types";
import { validateLookupInput } from "@/lib/validation";

/**
 * POST /api/lookup
 *
 * Synthetic demo endpoint. It validates the shape of the input, applies a
 * best-effort per-IP rate limit, waits a short simulated delay, and returns a
 * fully fictional payload from the built-in mock provider.
 *
 * - POST only; every other method returns 405.
 * - No third-party lookup service is called (no fetch/axios/network I/O here).
 * - Request bodies and submitted queries are never logged or persisted.
 * - All responses are marked `Cache-Control: no-store`.
 * - Responses echo only a MASKED version of the identifier.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

function jsonError(
  status: number,
  code: string,
  message: string,
  extraHeaders: Record<string, string> = {},
): NextResponse<LookupApiErrorResponse> {
  const body: LookupApiErrorResponse = {
    success: false,
    demo: true,
    error: { code, message },
  };

  return NextResponse.json(body, {
    status,
    headers: { ...NO_STORE_HEADERS, ...extraHeaders },
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request): Promise<NextResponse> {
  // 1. Best-effort per-IP rate limit (in-memory, per-process — see lib/rate-limit.ts).
  const clientIp = getClientIp(request);
  const limit = checkRateLimit(clientIp);

  if (!limit.allowed) {
    return jsonError(
      429,
      "rate_limited",
      "Too many demo lookups from this address. Please wait a minute and try again.",
      {
        "Retry-After": String(limit.retryAfterSeconds),
        "X-RateLimit-Limit": String(limit.limit),
        "X-RateLimit-Remaining": "0",
      },
    );
  }

  // 2. Parse JSON safely — malformed bodies become clean JSON errors.
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError(400, "invalid_json", "Request body must be valid JSON.");
  }

  if (!isRecord(payload)) {
    return jsonError(
      400,
      "invalid_body",
      'Request body must be a JSON object such as {"tool":"num","q":"0000000000"}.',
    );
  }

  // 3. Validate the tool and query. This is UI-level validation only and never
  //    establishes ownership, existence, or validity of any real identifier.
  const validation = validateLookupInput(payload.tool, payload.q);

  if (!validation.ok) {
    return jsonError(400, validation.code, validation.message);
  }

  // 4. Run the built-in mock provider (simulated delay + synthetic payload).
  const response: LookupSuccessResponse = await runMockLookup(
    validation.tool,
    validation.query,
  );

  return NextResponse.json(response, {
    status: 200,
    headers: NO_STORE_HEADERS,
  });
}

async function methodNotAllowed(): Promise<NextResponse> {
  return jsonError(405, "method_not_allowed", "Only POST is supported on /api/lookup.", {
    Allow: "POST",
  });
}

export const GET = methodNotAllowed;
export const HEAD = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
export const OPTIONS = methodNotAllowed;
