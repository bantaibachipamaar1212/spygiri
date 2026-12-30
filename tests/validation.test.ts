import { describe, expect, it } from "vitest";

import {
  MAX_QUERY_LENGTH,
  maskIdentifier,
  normalizePhone,
  normalizeUpi,
  validateLookupInput,
  type ValidationFailure,
  type ValidationResult,
  type ValidationSuccess,
} from "../lib/validation";

function expectValid(result: ValidationResult): ValidationSuccess {
  expect(result.ok).toBe(true);
  if (!result.ok) {
    throw new Error(`Expected a valid result, got: ${result.code} (${result.message})`);
  }
  return result;
}

function expectInvalid(result: ValidationResult, code: ValidationFailure["code"]) {
  expect(result.ok).toBe(false);
  if (result.ok) {
    throw new Error("Expected validation to fail");
  }
  expect(result.code).toBe(code);
  expect(result.message.length).toBeGreaterThan(0);
}

describe("phone number demo validation", () => {
  it("accepts a valid 10-digit demo number", () => {
    const result = validateLookupInput("num", "0000000000");
    expectValid(result);
    expect(result).toEqual({
      ok: true,
      tool: "num",
      query: "0000000000",
      maskedQuery: "00******00",
    });
  });

  it("accepts an optional +91 prefix", () => {
    expect(normalizePhone("+91 98765 43210")).toBe("9876543210");
    expect(normalizePhone("+919876543210")).toBe("9876543210");

    const withPrefix = expectValid(validateLookupInput("num", "+91 98765 43210"));
    expect(withPrefix.query).toBe("9876543210");
    expect(withPrefix.maskedQuery).toBe("98******10");
  });

  it("ignores spaces and hyphens", () => {
    expect(normalizePhone("98765 43210")).toBe("9876543210");
    expect(normalizePhone("98765-43210")).toBe("9876543210");
    expect(normalizePhone("  98765 - 43210  ")).toBe("9876543210");
    expect(normalizePhone("98765   43210")).toBe("9876543210");
  });

  it("trims surrounding whitespace before validating", () => {
    const result = expectValid(validateLookupInput("num", "  0000000000  "));
    expect(result.query).toBe("0000000000");
  });

  it("rejects short numbers", () => {
    expect(normalizePhone("123456789")).toBeNull();
    expectInvalid(validateLookupInput("num", "123456789"), "invalid_phone_number");
  });

  it("rejects long numbers", () => {
    expect(normalizePhone("12345678901")).toBeNull();
    expectInvalid(validateLookupInput("num", "12345678901"), "invalid_phone_number");
  });

  it("rejects non-digit characters", () => {
    expect(normalizePhone("98765 4321A")).toBeNull();
    expectInvalid(validateLookupInput("num", "abcdefghij"), "invalid_phone_number");
  });

  it("rejects a bare 91 prefix without the plus sign", () => {
    expect(normalizePhone("919876543210")).toBeNull();
    expect(normalizePhone("91-98765-43210")).toBeNull();
  });

  it("rejects other country codes", () => {
    expect(normalizePhone("+1 415 555 0100")).toBeNull();
    expectInvalid(validateLookupInput("num", "+1 415 555 0100"), "invalid_phone_number");
  });
});

describe("UPI ID demo validation", () => {
  it("accepts a valid demo UPI ID", () => {
    const result = expectValid(validateLookupInput("upi2info", "demo@mock"));
    expect(result.query).toBe("demo@mock");
    expect(result.maskedQuery).toBe("de***@mock");
  });

  it("accepts UPI-like IDs with dots, underscores, and hyphens", () => {
    expect(normalizeUpi("demo.user_1-test@mock-bank.example")).toBe("demo.user_1-test@mock-bank.example");
    expect(normalizeUpi("test-user@mock.test")).toBe("test-user@mock.test");
  });

  it("trims surrounding whitespace", () => {
    expectValid(validateLookupInput("upi2info", "  demo@mock  "));
  });

  it("rejects values missing the @ separator", () => {
    expect(normalizeUpi("demomock")).toBeNull();
    expect(normalizeUpi("demo@")).toBeNull();
    expect(normalizeUpi("@mock")).toBeNull();
    expectInvalid(validateLookupInput("upi2info", "demomock"), "invalid_upi_id");
  });

  it("rejects too-short local parts and domains", () => {
    expect(normalizeUpi("a@mock")).toBeNull();
    expect(normalizeUpi("demo@m")).toBeNull();
    expectInvalid(validateLookupInput("upi2info", "a@mock"), "invalid_upi_id");
    expectInvalid(validateLookupInput("upi2info", "demo@m"), "invalid_upi_id");
  });

  it("rejects illegal characters", () => {
    expect(normalizeUpi("demo name@mock")).toBeNull();
    expect(normalizeUpi("demo@mock!")).toBeNull();
    expect(normalizeUpi("demo@mock extra")).toBeNull();
  });

  it("rejects overly long local parts and domains", () => {
    const longLocal = `${"a".repeat(65)}@mock`;
    const longDomain = `demo@${"b".repeat(33)}`;
    expect(normalizeUpi(longLocal)).toBeNull();
    expect(normalizeUpi(longDomain)).toBeNull();
  });
});

describe("shared input rules", () => {
  it("rejects empty input", () => {
    expectInvalid(validateLookupInput("num", ""), "empty_input");
    expectInvalid(validateLookupInput("num", "   "), "empty_input");
    expectInvalid(validateLookupInput("upi2info", ""), "empty_input");
    expectInvalid(validateLookupInput("upi2info", "\t\n "), "empty_input");
  });

  it("rejects non-string input", () => {
    expectInvalid(validateLookupInput("num", undefined), "invalid_input");
    expectInvalid(validateLookupInput("num", null), "invalid_input");
    expectInvalid(validateLookupInput("num", 1234567890), "invalid_input");
    expectInvalid(validateLookupInput("num", { q: "0000000000" }), "invalid_input");
  });

  it("rejects excessive length for both tools", () => {
    const tooLong = "a".repeat(MAX_QUERY_LENGTH + 1);
    expect(tooLong).toHaveLength(101);
    expectInvalid(validateLookupInput("num", tooLong), "input_too_long");
    expectInvalid(validateLookupInput("upi2info", tooLong), "input_too_long");
  });

  it("enforces the length limit after trimming", () => {
    const padded = `   ${"a".repeat(MAX_QUERY_LENGTH)}   `;
    const result = validateLookupInput("upi2info", padded);
    // Length is within the limit after trimming, so it fails on format instead.
    expectInvalid(result, "invalid_upi_id");
  });

  it("rejects unknown tools", () => {
    expectInvalid(validateLookupInput("phone", "0000000000"), "invalid_tool");
    expectInvalid(validateLookupInput("upi", "demo@mock"), "invalid_tool");
    expectInvalid(validateLookupInput(undefined, "0000000000"), "invalid_tool");
  });
});

describe("identifier masking", () => {
  it("masks phone numbers", () => {
    expect(maskIdentifier("num", "0000000000")).toBe("00******00");
    expect(maskIdentifier("num", "9876543210")).toBe("98******10");
  });

  it("masks UPI IDs by hiding the local part", () => {
    expect(maskIdentifier("upi2info", "demo@mock")).toBe("de***@mock");
    expect(maskIdentifier("upi2info", "test.user@mock-bank.example")).toBe("te***@mock-bank.example");
  });

  it("never echoes the full identifier in a successful response", () => {
    const phone = expectValid(validateLookupInput("num", "9876543210"));
    expect(phone.maskedQuery).not.toBe(phone.query);
    expect(phone.maskedQuery).not.toContain(phone.query);

    const upi = expectValid(validateLookupInput("upi2info", "demo@mock"));
    expect(upi.maskedQuery).not.toBe(upi.query);
    expect(upi.maskedQuery).not.toContain("demo@mock");
  });
});