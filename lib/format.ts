const ACRONYMS: Record<string, string> = {
  id: "ID",
  upi: "UPI",
  json: "JSON",
  url: "URL",
  api: "API",
  http: "HTTP",
  https: "HTTPS",
  ip: "IP",
  uid: "UID",
  otp: "OTP",
  vpa: "VPA",
};

/**
 * Converts camelCase / snake_case keys into readable Title Case labels while
 * keeping common acronyms uppercase.
 *
 * Examples:
 *   lookupType         -> "Lookup Type"
 *   masked_query       -> "Masked Query"
 *   requestId          -> "Request ID"
 *   demoSampleVersion  -> "Demo Sample Version"
 */
export function humanizeKey(key: string): string {
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/[_.-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter((word) => word.length > 0);

  if (words.length === 0) {
    return key;
  }

  return words
    .map((word) => {
      const lower = word.toLowerCase();
      const acronym = ACRONYMS[lower];
      if (acronym) return acronym;
      // Preserve tokens that are already ALL CAPS (e.g. "UPI", "V2").
      if (/^[A-Z0-9]+$/.test(word)) return word;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}