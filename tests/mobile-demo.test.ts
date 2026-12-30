import { describe, expect, it } from "vitest";

import { runLocalDemoLookup } from "../lib/mock-provider";

describe("mobile-shell local demo lookup", () => {
  it("returns the same synthetic masked payload shape as /api/lookup", () => {
    const result = runLocalDemoLookup("num", "0000000000");

    expect(result.success).toBe(true);
    if (!result.success) {
      throw new Error("Expected a successful demo lookup");
    }

    expect(result.demo).toBe(true);
    expect(result.data.lookupType).toBe("Phone Number");
    expect(result.data.maskedQuery).toBe("00******00");
    expect(result.data.status).toBe("demo_success");
    expect(result.data.sampleProfile.displayName).toBe("Demo User");
    expect(result.data.metadata.synthetic).toBe(true);
    expect(result.data.metadata.verified).toBe(false);
    expect(result.data.metadata.source).toBe("Built-in mock provider");
    expect(result.data.metadata.notice).toBe("Synthetic data — not a real verification");
    expect(result.requestId).toMatch(/^demo-/);
    expect(typeof result.generatedAt).toBe("string");
    expect(JSON.stringify(result)).not.toContain("0000000000");
  });

  it("supports UPI mode with the same fictional profile", () => {
    const result = runLocalDemoLookup("upi2info", "demo@mock");

    expect(result.success).toBe(true);
    if (!result.success) {
      throw new Error("Expected a successful demo lookup");
    }

    expect(result.data.lookupType).toBe("UPI ID");
    expect(result.data.maskedQuery).toBe("de***@mock");
    expect(result.data.metadata.sampleSignals).toContain("No bank lookup performed");
    expect(JSON.stringify(result)).not.toContain("demo@mock");
  });

  it("returns the same validation errors as the API route", () => {
    expect(runLocalDemoLookup("upi2info", "not-a-upi")).toEqual({
      success: false,
      demo: true,
      error: {
        code: "invalid_upi_id",
        message: expect.any(String),
      },
    });

    expect(runLocalDemoLookup("num", "")).toMatchObject({
      success: false,
      demo: true,
      error: { code: "empty_input" },
    });

    expect(runLocalDemoLookup("num", "a".repeat(101))).toMatchObject({
      success: false,
      demo: true,
      error: { code: "input_too_long" },
    });
  });
});
