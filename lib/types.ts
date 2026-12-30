/**
 * Shared types for the Lookup Lab demo.
 *
 * Everything in this project is synthetic demo data. No real phone numbers,
 * UPI IDs, names, banks, or accounts are ever fetched, stored, or verified.
 */

export const LOOKUP_TOOLS = ["num", "upi2info"] as const;

export type LookupTool = (typeof LOOKUP_TOOLS)[number];

export interface LookupRequestBody {
  tool: LookupTool;
  q: string;
}

/** A JSON-like value. Used by the generic result renderer. */
export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

/** Clearly fictional profile data returned for phone-number demo lookups. */
export interface NumberSampleProfile {
  displayName: string;
  carrier: string;
  region: string;
  numberType: string;
}

/** Clearly fictional profile data returned for UPI demo lookups. */
export interface UpiSampleProfile {
  displayName: string;
  bankName: string;
  accountStatus: string;
}

export type SampleProfile = NumberSampleProfile | UpiSampleProfile;

export interface LookupMetadata {
  /** Always true: this payload is generated locally, never fetched. */
  synthetic: true;
  /** Always false: nothing is verified. */
  verified: false;
  source: string;
  /** Human-readable reminder that must be visible in the UI. */
  notice: string;
  /** Always null: no external provider was contacted. */
  externalProvider: null;
  demoSampleVersion: number;
  /** Short list of explicit "nothing was looked up" statements. */
  sampleSignals: string[];
}

export interface LookupSuccessData {
  lookupType: string;
  maskedQuery: string;
  status: "demo_success";
  sampleProfile: SampleProfile;
  metadata: LookupMetadata;
}

export interface LookupSuccessResponse {
  success: true;
  demo: true;
  data: LookupSuccessData;
  requestId: string;
  generatedAt: string;
}

export interface LookupApiErrorBody {
  code: string;
  message: string;
}

export interface LookupApiErrorResponse {
  success: false;
  demo: true;
  error: LookupApiErrorBody;
}

export type LookupApiResponse = LookupSuccessResponse | LookupApiErrorResponse;