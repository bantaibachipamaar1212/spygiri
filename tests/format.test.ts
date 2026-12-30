import { describe, expect, it } from "vitest";

import { humanizeKey } from "../lib/format";

describe("humanizeKey", () => {
  it("converts camelCase keys to readable labels", () => {
    expect(humanizeKey("lookupType")).toBe("Lookup Type");
    expect(humanizeKey("maskedQuery")).toBe("Masked Query");
    expect(humanizeKey("demoSampleVersion")).toBe("Demo Sample Version");
    expect(humanizeKey("generatedAt")).toBe("Generated At");
    expect(humanizeKey("externalProvider")).toBe("External Provider");
  });

  it("converts snake_case and kebab-case keys", () => {
    expect(humanizeKey("lookup_type")).toBe("Lookup Type");
    expect(humanizeKey("masked_query")).toBe("Masked Query");
    expect(humanizeKey("demo-sample-version")).toBe("Demo Sample Version");
  });

  it("keeps common acronyms uppercase", () => {
    expect(humanizeKey("requestId")).toBe("Request ID");
    expect(humanizeKey("upi_id")).toBe("UPI ID");
    expect(humanizeKey("jsonPayload")).toBe("JSON Payload");
  });

  it("handles already-readable and empty-ish keys", () => {
    expect(humanizeKey("success")).toBe("Success");
    expect(humanizeKey("demo")).toBe("Demo");
    expect(humanizeKey("  ")).toBe("  ");
  });
});