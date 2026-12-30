import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import JsonValue from "../components/json-value";
import ResultCard from "../components/result-card";
import { getMockLookupResponse } from "../lib/mock-provider";

const numberResult = getMockLookupResponse("num", "0000000000");
const upiResult = getMockLookupResponse("upi2info", "demo@mock");

function renderResultCard(result: typeof numberResult): string {
  return renderToStaticMarkup(<ResultCard result={result} onReset={() => undefined} />);
}

describe("ResultCard rendering", () => {
  it("shows prominent demo labels and never a real-looking verified badge", () => {
    const html = renderResultCard(numberResult);

    expect(html).toContain("DEMO RESULT");
    expect(html).toContain("DEMO");
    expect(html).toContain("Synthetic data — not a real verification");
    expect(html).toContain("Not verified — demo");
    // No standalone "Verified" badge is rendered anywhere (the metadata field
    // label is rendered next to its value, which is `false`).
    expect(html).not.toContain(">Verified</span>");
    expect(html).not.toContain(">Verified</div>");
    expect(html).toContain("Verified</dt>");
    expect(html).toContain("false");
  });

  it("renders every field returned by the mock provider for phone mode", () => {
    const html = renderResultCard(numberResult);

    // Top-level fields
    expect(html).toContain("Success");
    expect(html).toContain("Demo");
    expect(html).toContain("Request ID");
    expect(html).toContain("Generated At");
    expect(html).toContain("Data");

    // Nested sample profile
    expect(html).toContain("Sample Profile");
    expect(html).toContain("Display Name");
    expect(html).toContain("Demo User");
    expect(html).toContain("Carrier");
    expect(html).toContain("Mock Telecom");
    expect(html).toContain("Region");
    expect(html).toContain("Test Region");
    expect(html).toContain("Number Type");
    expect(html).toContain("Synthetic Sample");

    // Metadata: booleans, strings, null, number, array
    expect(html).toContain("Metadata");
    expect(html).toContain("Verified");
    expect(html).toContain("false");
    expect(html).toContain("Source");
    expect(html).toContain("Built-in mock provider");
    expect(html).toContain("Notice");
    expect(html).toContain("External Provider");
    expect(html).toContain("null");
    expect(html).toContain("Demo Sample Version");
    expect(html).toContain("Sample Signals");
    expect(html).toContain("No telecom lookup performed");
    expect(html).toContain("No identity or ownership check performed");

    // Masked query + summary
    expect(html).toContain("Masked Query");
    expect(html).toContain("00******00");
    expect(html).toContain("Phone Number");

    // Raw JSON section controls
    expect(html).toContain("Raw JSON");
    expect(html).toContain("Copy JSON");
    expect(html).toContain("Reset");
  });

  it("renders every field returned by the mock provider for UPI mode", () => {
    const html = renderResultCard(upiResult);

    expect(html).toContain("UPI ID");
    expect(html).toContain("de***@mock");
    expect(html).toContain("Bank Name");
    expect(html).toContain("Example Bank");
    expect(html).toContain("Account Status");
    expect(html).toContain("No bank lookup performed");
    expect(html).toContain("No payment or account check performed");
  });

  it("never renders [object Object] or echoes the raw submitted query", () => {
    const html = renderResultCard(numberResult);

    expect(html).not.toContain("[object Object]");
    expect(html).not.toContain("0000000000");
  });
});

describe("JsonValue renderer", () => {
  it("renders nested objects, arrays, booleans, numbers, null, and empty strings", () => {
    const value = {
      nested: {
        count: 3,
        flag: true,
        nothing: null,
        empty: "",
        list: ["alpha", 2, false, { deep: { deeper: ["x"] } }],
      },
    };

    const html = renderToStaticMarkup(<JsonValue value={value} />);

    expect(html).toContain("Nested");
    expect(html).toContain("Count");
    expect(html).toContain("Flag");
    expect(html).toContain("Nothing");
    expect(html).toContain("Empty");
    expect(html).toContain("List");
    expect(html).toContain("[0]");
    expect(html).toContain("[1]");
    expect(html).toContain("[2]");
    expect(html).toContain("[3]");
    expect(html).toContain("Deep");
    expect(html).toContain("Deeper");
    expect(html).toContain("alpha");
    expect(html).toContain("2");
    expect(html).toContain("true");
    expect(html).toContain("false");
    expect(html).toContain("null");
    expect(html).toContain("&quot;&quot;");
    expect(html).not.toContain("[object Object]");
  });

  it("renders arrays at the top level", () => {
    const html = renderToStaticMarkup(<JsonValue value={["one", "two"]} />);
    expect(html).toContain("one");
    expect(html).toContain("two");
    expect(html).toContain("[0]");
    expect(html).toContain("[1]");
  });

  it("escapes HTML-like strings instead of injecting them", () => {
    const html = renderToStaticMarkup(
      <JsonValue value={{ note: '<img src=x onerror="alert(1)">' }} />,
    );

    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
    expect(html).not.toContain("[object Object]");
  });

  it("handles null-prototype objects safely", () => {
    const value = Object.create(null) as Record<string, unknown>;
    value.plain = "value";

    const html = renderToStaticMarkup(<JsonValue value={value} />);
    expect(html).toContain("Plain");
    expect(html).toContain("value");
    expect(html).not.toContain("[object Object]");
  });
});