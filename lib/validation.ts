import { LOOKUP_TOOLS, type LookupTool } from "./types";

/**
 * Maximum allowed length for a submitted query (after trimming).
 */
export const MAX_QUERY_LENGTH = 100;

/**
 * Optional "+91" prefix followed by exactly 10 digits.
 * This check is purely cosmetic: it shapes the demo UI and never establishes
 * that a number exists, is active, or belongs to anyone.
 */
const PHONE_PATTERN = /^(?:\+91)?(\d{10})$/;

/**
 * Broad, UPI-like pattern used for demo validation only:
 * a name@bank style string. No bank or payment provider is contacted.
 */
const UPI_PATTERN = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$/;

export type ValidationErrorCode =
  | "invalid_tool"
  | "invalid_input"
  | "empty_input"
  | "input_too_long"
  | "invalid_phone_number"
  | "invalid_upi_id";

export type ValidationSuccess = {
  ok: true;
  tool: LookupTool;
  /** Normalised identifier: digits only for numbers, trimmed value for UPI IDs. */
  query: string;
  /** Masked identifier that is safe to echo back and display. */
  maskedQuery: string;
};

export type ValidationFailure = {
  ok: false;
  code: ValidationErrorCode;
  message: string;
};

export type ValidationResult = ValidationSuccess | ValidationFailure;

export function isLookupTool(value: unknown): value is LookupTool {
  return typeof value === "string" && (LOOKUP_TOOLS as readonly string[]).includes(value);
}

/**
 * Strips spaces and hyphens, then checks the optional +91 prefix + 10 digits.
 * Returns the 10-digit number or null when the input does not match.
 */
export function normalizePhone(raw: string): string | null {
  const compact = raw.replace(/[\s-]+/g, "");
  const match = PHONE_PATTERN.exec(compact);
  return match ? match[1] : null;
}

/**
 * Validates a broad UPI-like pattern and returns the trimmed value or null.
 */
export function normalizeUpi(raw: string): string | null {
  const trimmed = raw.trim();
  return UPI_PATTERN.test(trimmed) ? trimmed : null;
}

/**
 * Masks a normalised identifier so it is never echoed back in full.
 * - Phone: first two digits + six stars + last two digits, e.g. "00******00"
 * - UPI: first two characters of the local part + "***" + the domain, e.g. "de***@mock"
 */
export function maskIdentifier(tool: LookupTool, normalized: string): string {
  if (tool === "num") {
    const digits = normalized.replace(/\D/g, "");
    if (digits.length < 4) return "***";
    return `${digits.slice(0, 2)}******${digits.slice(-2)}`;
  }

  const at = normalized.indexOf("@");
  if (at <= 0) return "***";
  const localPart = normalized.slice(0, at);
  const domain = normalized.slice(at + 1);
  return `${localPart.slice(0, 2)}***@${domain}`;
}

/**
 * Validates a lookup request payload. Pure function, shared by the API route
 * and the client-side form (the server remains the source of truth).
 */
export function validateLookupInput(tool: unknown, rawQ: unknown): ValidationResult {
  if (!isLookupTool(tool)) {
    return {
      ok: false,
      code: "invalid_tool",
      message: 'Tool must be either "num" (phone number) or "upi2info" (UPI ID).',
    };
  }

  if (typeof rawQ !== "string") {
    return {
      ok: false,
      code: "invalid_input",
      message: "Input must be a string value.",
    };
  }

  const trimmed = rawQ.trim();

  if (trimmed.length === 0) {
    return {
      ok: false,
      code: "empty_input",
      message: tool === "num" ? "Please enter a phone number." : "Please enter a UPI ID.",
    };
  }

  if (trimmed.length > MAX_QUERY_LENGTH) {
    return {
      ok: false,
      code: "input_too_long",
      message: `Input is too long. Please keep it under ${MAX_QUERY_LENGTH} characters.`,
    };
  }

  const normalized = tool === "num" ? normalizePhone(trimmed) : normalizeUpi(trimmed);

  if (!normalized) {
    return {
      ok: false,
      code: tool === "num" ? "invalid_phone_number" : "invalid_upi_id",
      message:
        tool === "num"
          ? "Enter a 10-digit phone number, optionally starting with +91. Spaces and hyphens are ignored."
          : "Enter a UPI-like ID such as demo@mock (2-64 characters before @, then a domain).",
    };
  }

  return {
    ok: true,
    tool,
    query: normalized,
    maskedQuery: maskIdentifier(tool, normalized),
  };
}