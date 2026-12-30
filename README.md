# Lookup Lab — Number & UPI Lookup Demo

A polished, responsive **Next.js UI/UX demonstration** where a visitor selects **Phone Number** or **UPI ID**, enters a value, submits it to the project's own `POST /api/lookup` route, and sees a clearly labelled **synthetic demo result**.

> ### ⚠️ Synthetic-data disclaimer
>
> **Everything in this project is fake demo data.** No real phone number, UPI ID, bank, telecom record, name, or identity is looked up, checked, stored, or verified. Every result is generated locally by a built-in mock provider and is visibly marked **DEMO**, **Not verified — demo**, and **“Synthetic data — not a real verification”**.
>
> This project does **not** call, embed, proxy, or reference any third-party lookup endpoint, OSINT service, or unofficial API. It is a front-end/backend craft showcase, not a verification tool.

![Lookup Lab screenshot placeholder](./docs/screenshot-placeholder.svg)

_Screenshot placeholder — replace `docs/screenshot-placeholder.svg` with a capture of the running app._

---

## Features

- **Single-page client experience** with two accessible tabs: **Phone Number** and **UPI ID**.
- **Dynamic input** per tab: label, placeholder, helper text, example value, and validation message.
- **Example fill buttons** — `0000000000` for number mode and `demo@mock` for UPI mode.
- **Rich interaction states** — empty state with instructions, animated loading skeleton, inline validation errors, API error card with **Retry**, reset/clear, and stale-result protection when rapidly switching tabs or resubmitting.
- **Generic JSON renderer** — displays **every** field returned by the backend (strings, numbers, booleans, `null`, arrays, and nested objects) with camelCase/snake_case keys converted to readable labels. Never renders `[object Object]` and never injects HTML.
- **Raw JSON + Copy JSON** with temporary “Copied” feedback.
- **Self-hosted mock API** at `POST /api/lookup` with safe JSON parsing, input validation, masking, a best-effort per-IP rate limit, a simulated 400–700 ms delay, and `Cache-Control: no-store`.
- **Premium dark UI** — near-black navy background, subtle cyan/violet radial glows, glassmorphism card, gradient accents, system font stack (no external font downloads), keyboard focus rings, and `prefers-reduced-motion` support. Responsive from 360 px mobile up to desktop.
- **Quality gates** — ESLint (`next/core-web-vitals`), Vitest unit tests, and a GitHub Actions CI workflow with no required secrets.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 14.2.x (App Router) |
| Language | TypeScript (strict) |
| UI | React 18, Tailwind CSS 3.4.x, lucide-react |
| API | Next.js Route Handler (`app/api/lookup/route.web.ts`) |
| Mobile shell | Capacitor 7 (Android WebView, static export) |
| Tests | Vitest |
| Linting | ESLint 8 with `eslint-config-next` |
| CI | GitHub Actions on `ubuntu-latest`, Node.js 20 |
| Package manager | npm |

No database, authentication, analytics, tracking, paid services, or required environment variables are used.

## Project structure

```text
app/
  layout.tsx            # Metadata, viewport, root layout, background theme
  page.tsx              # Header, hero, lookup app, footer disclaimer
  globals.css           # Tailwind layers, gradient utilities, reduced-motion rules
  api/lookup/route.web.ts # POST-only synthetic lookup endpoint (web builds only)
components/
  lookup-app.tsx        # Client-side tabs, form, states, fetch + abort logic
  result-card.tsx       # Demo result card, summary, fields, raw JSON, copy, reset
  json-value.tsx        # Recursive, safe JSON renderer
lib/
  types.ts              # Shared request/response types
  validation.ts         # Demo validation + masking (shared by client and API)
  format.ts             # Key humanization for readable labels
  mock-provider.ts      # Built-in synthetic data provider (no network I/O)
  rate-limit.ts         # Best-effort in-memory per-IP rate limiter
  demo-client.ts        # Local synthetic lookup for the Android/iOS shell
tests/
  validation.test.ts    # Validation + masking unit tests
  format.test.ts        # Key humanization unit tests
  result-card.test.tsx  # Server-rendered UI checks (all fields, demo labels, safe escaping)
  mobile-demo.test.ts   # Mobile-shell local lookup parity with /api/lookup
vitest.config.ts        # Vitest config (mirrors the "@/*" path alias)
docs/
  screenshot-placeholder.svg
assets/                   # Source art for the app icon + splash screens
android/                  # Capacitor Android project (wrapper around the static build)
capacitor.config.json     # Capacitor config (appId, appName, webDir: out)
next.config.mjs           # Web config; MOBILE_BUILD=1 switches to a static export
.github/workflows/ci.yml  # Lint → test → build on push and pull_request
.github/workflows/android-apk.yml # Builds the debug APK and uploads it as an artifact
.env.example              # DEMO_MODE=true (optional marker only)
```

## Local setup

Requirements: **Node.js 20+** and npm.

```bash
# 1. Install dependencies exactly as pinned in package-lock.json
npm ci

# 2. (Optional) copy the sample environment file
cp .env.example .env.local

# 3. Start the dev server
npm run dev
```

Open <http://localhost:3000>.

The demo does not need any environment variables. `.env.example` contains only `DEMO_MODE=true` as an optional marker; no secrets or credentials are read or required.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Create a production build (web app, includes `/api/lookup`) |
| `npm run build:mobile` | Create a static export (`out/`) for the Android/iOS shell |
| `npm run cap:sync` | Copy the static export into the Capacitor Android project |
| `npm run apk:debug` | Build the static export, sync Capacitor, and run `gradlew assembleDebug` |
| `npm run start` | Serve the production build locally |
| `npm run lint` | Run ESLint via `next lint` |
| `npm test` | Run Vitest once (`vitest run`) |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run typecheck` | TypeScript check with `tsc --noEmit` |

## How the demo works

1. The page renders a client-side lookup card with two tabs.
2. On submit (button or **Enter**), the browser validates the input locally, then calls the app's **own** route:

   ```text
   POST /api/lookup
   Content-Type: application/json

   { "tool": "num", "q": "0000000000" }
   ```

3. The route validates the payload, applies a best-effort per-IP rate limit, simulates a 400–700 ms processing delay, and returns a fully synthetic payload from `lib/mock-provider.ts`.
4. The UI shows a **DEMO RESULT** card with a “Not verified — demo” badge, a prominent “Synthetic data — not a real verification” notice, a concise summary, **every** response field rendered recursively, and a collapsible raw JSON view with a Copy JSON button.

### API request / response examples (dummy values only)

**Phone Number mode**

```bash
curl -i -X POST http://localhost:3000/api/lookup \
  -H "Content-Type: application/json" \
  -d '{"tool":"num","q":"0000000000"}'
```

```json
{
  "success": true,
  "demo": true,
  "data": {
    "lookupType": "Phone Number",
    "maskedQuery": "00******00",
    "status": "demo_success",
    "sampleProfile": {
      "displayName": "Demo User",
      "carrier": "Mock Telecom",
      "region": "Test Region",
      "numberType": "Synthetic Sample"
    },
    "metadata": {
      "synthetic": true,
      "verified": false,
      "source": "Built-in mock provider",
      "notice": "Synthetic data — not a real verification",
      "externalProvider": null,
      "demoSampleVersion": 1,
      "sampleSignals": [
        "No telecom lookup performed",
        "No identity or ownership check performed"
      ]
    }
  },
  "requestId": "demo-…",
  "generatedAt": "2026-01-01T00:00:00.000Z"
}
```

**UPI ID mode**

```bash
curl -i -X POST http://localhost:3000/api/lookup \
  -H "Content-Type: application/json" \
  -d '{"tool":"upi2info","q":"demo@mock"}'
```

```json
{
  "success": true,
  "demo": true,
  "data": {
    "lookupType": "UPI ID",
    "maskedQuery": "de***@mock",
    "status": "demo_success",
    "sampleProfile": {
      "displayName": "Demo User",
      "bankName": "Example Bank",
      "accountStatus": "Synthetic Sample"
    },
    "metadata": {
      "synthetic": true,
      "verified": false,
      "source": "Built-in mock provider",
      "notice": "Synthetic data — not a real verification",
      "externalProvider": null,
      "demoSampleVersion": 1,
      "sampleSignals": [
        "No bank lookup performed",
        "No payment or account check performed"
      ]
    }
  },
  "requestId": "demo-…",
  "generatedAt": "2026-01-01T00:00:00.000Z"
}
```

**Error responses** use HTTP 400 with a clean JSON body and the same `demo: true` marker:

```json
{
  "success": false,
  "demo": true,
  "error": {
    "code": "invalid_phone_number",
    "message": "Enter a 10-digit phone number, optionally starting with +91. Spaces and hyphens are ignored."
  }
}
```

Other error codes: `invalid_json`, `invalid_body`, `invalid_tool`, `invalid_input`, `empty_input`, `input_too_long`, `invalid_upi_id`, `rate_limited` (HTTP 429 with `Retry-After`), and `method_not_allowed` (HTTP 405 for anything other than POST, with `Allow: POST`).

Every lookup response includes `Cache-Control: no-store`. The identifier is **never** echoed in full — responses contain only the masked value (`maskedQuery`). Request bodies and queries are never written to server logs.

## Validation behaviour

Validation is **cosmetic only** — it exists to demonstrate the UI. It does not establish that any number or UPI ID exists, is active, or belongs to anyone.

### Phone Number (`tool: "num"`)

- Input is trimmed; maximum length is **100 characters**.
- Spaces and hyphens are removed.
- Accepts an optional `+91` prefix followed by **exactly 10 digits**, or exactly 10 digits on their own.
- Rejects short/long numbers, non-digits, bare `91` prefixes without `+`, and other country codes.
- Masking: first 2 digits + `******` + last 2 digits (for example `0000000000` → `00******00`).

### UPI ID (`tool: "upi2info"`)

- Input is trimmed; maximum length is **100 characters**.
- Broad UPI-like pattern: `^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$`.
- No bank or payment provider is contacted.
- Masking: first 2 characters of the local part + `***` + domain (for example `demo@mock` → `de***@mock`).

### Rate limiting

The API enforces a **best-effort, in-memory, per-IP** limit of about **10 requests per minute** (sliding 60-second window). Key details:

- State lives in the Node.js process only: it resets on restart and is not shared across instances.
- Behind serverless or multi-instance deployments each instance keeps its own counter, so the effective limit is higher than 10/minute.
- **Production-grade distributed rate limiting would require Redis or another shared store** (for example a gateway-level limiter or Upstash Redis).
- The client IP is used only as an in-memory bucket key and is never logged, stored, or returned.

## Frontend behaviour

- **Empty state** with a simple illustration icon and step-by-step instructions.
- **Loading state** with an animated skeleton and a spinner on the submit button (“Searching demo data…”); inputs and the example button are disabled while loading.
- **Inline validation errors** with `role="alert"` and `aria-invalid` / `aria-describedby` wiring.
- **API error card** with a Retry button; non-JSON responses and network failures are handled without crashing.
- **Stale-result protection**: an incrementing request sequence token plus `AbortController` discards responses from aborted or superseded requests, so rapidly changing tabs or resubmitting can never show stale results.
- **Tabs** follow the ARIA tabs pattern: `role="tablist"`, `role="tab"`, `aria-selected`, roving `tabIndex`, and Left/Right/Home/End keyboard navigation.
- **Safe rendering**: JSON is rendered as text only (React escapes it); no `dangerouslySetInnerHTML` is used anywhere, so returned values can never inject HTML.
- **Accessibility**: visible keyboard focus rings, high-contrast text, labelled inputs, `aria-live` status announcements, and full `prefers-reduced-motion` support.
- **Responsive**: verified at 360 px mobile, tablet, and desktop widths with no horizontal overflow.

## Testing

```bash
npm test
```

Vitest unit tests cover:

- Valid 10-digit demo numbers (`0000000000`).
- Optional `+91` prefix handling.
- Spaces and hyphens in phone numbers.
- Invalid short and long numbers, non-digits, bare `91` prefixes, and other country codes.
- Valid demo UPI IDs (`demo@mock`, plus dots/underscores/hyphens).
- Missing `@`, too-short local parts/domains, illegal characters, and overly long UPI inputs.
- Empty input, non-string input, unknown tools, and excessive length (> 100 characters).
- Masking behaviour (the full identifier is never echoed back).
- `humanizeKey` label conversion used by the JSON renderer.
- Mobile-shell parity: the Android build runs the same `validateLookupInput` + `getMockLookupResponse` code as the API route (`lib/demo-client.ts`), so results stay synthetic and masked.
- Server-rendered result card and JSON renderer: every response field is shown (including nested objects, arrays, booleans, numbers, and `null`), the demo labels and "Synthetic data — not a real verification" notice are present, no `[object Object]` appears, and HTML-like strings are escaped rather than injected.

## GitHub Actions CI

`.github/workflows/ci.yml` runs on **push** and **pull_request** on `ubuntu-latest`:

1. `actions/checkout@v4`
2. `actions/setup-node@v4` with **Node.js 20** and npm caching
3. `npm ci`
4. `npm run lint`
5. `npm test`
6. `npm run build`

The workflow requires **no deployment tokens, secrets, or environment variables**, and it cancels superseded runs for the same ref.

## Android app (APK)

The same interface ships as an **installable Android demo app** built with [Capacitor](https://capacitorjs.com) 7. It is a thin native shell around a static export of this Next.js app:

- `npm run build:mobile` sets `MOBILE_BUILD=1`, which makes `next.config.mjs` emit a fully static bundle (`out/`) and exclude the server route (`app/api/lookup/route.web.ts`). A WebView has no Node.js server, so `/api/lookup` is intentionally not part of the mobile bundle.
- Inside the shell, the client detects `Capacitor.isNativePlatform()` and runs the **exact same validation and built-in mock provider locally** (`lib/demo-client.ts`). Nothing changes about the data: it is still synthetic, still masked (`00******00`, `de***@mock`), still delayed 400–700 ms, still labelled **DEMO RESULT**, **Not verified — demo**, and **“Synthetic data — not a real verification”**.
- The APK makes **no network requests** and contains no third-party lookup code.

### Download a prebuilt APK

- **Direct download (GitHub Release `v1.0.0-android`)**:
  <https://github.com/bantaibachipamaar1212/spygiri/releases/download/v1.0.0-android/lookup-lab-demo-debug.apk>
  (~7.9 MB, debug-signed `lookup-lab-demo-debug.apk`)
- **GitHub Actions artifacts**: every run of the **Android APK** workflow uploads `lookup-lab-demo-debug-apk` (30-day retention).

The APK is a **debug-signed demo build** — install it on a phone with “Install unknown apps” enabled for your browser or file manager. It is not intended for Play Store distribution. The app makes **no network requests** and every result is labelled **DEMO** / **Not verified — demo** / **“Synthetic data — not a real verification”**.

> Tip: the workflow attaches a fresh APK to the `v1.0.0-android` release on every push, so the link above always points at the latest build.

### Build it locally

Requirements: Node.js 20+, JDK 21, and the Android SDK (easiest via Android Studio).

```bash
npm ci
npm run build:mobile      # static export -> out/
npm run cap:sync          # copy web assets into android/
cd android
./gradlew assembleDebug   # -> android/app/build/outputs/apk/debug/app-debug.apk
```

On macOS/Linux you can run all of the above with `npm run apk:debug`.

### Android CI workflow

`.github/workflows/android-apk.yml` runs on push, pull_request, and manual dispatch on `ubuntu-latest` (which ships the Android SDK):

1. `actions/checkout@v4`
2. `actions/setup-node@v4` (Node 20, npm cache)
3. `actions/setup-java@v4` (Temurin JDK 21)
4. `npm ci`
5. `npm run build:mobile`
6. `npm run cap:sync`
7. `./gradlew assembleDebug` inside `android/`
8. `Inspect APK` lists the APK, its SHA-256, and key contents (`AndroidManifest.xml`, `classes.dex`, `assets/public/index.html`)
9. `actions/upload-artifact@v4` uploads `app-debug.apk`
10. On pushes, the APK is uploaded to the `v1.0.0-android` GitHub Release (via `curl` against the release-assets API)

No secrets, signing keys, or environment variables are needed.

## Deployment (Vercel)

No secrets or environment variables are required.

1. Push this repository to GitHub.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Keep the detected framework preset **Next.js** and the default build settings (`npm run build`, output `.next`).
4. Leave environment variables empty — nothing is required. (`DEMO_MODE=true` is optional and unused by the app.)
5. Deploy. The `/api/lookup` route works out of the box on Vercel's Node.js runtime.

> Note: on serverless platforms the per-IP rate limiter is per-instance and best-effort only, as described above.

## Repository hygiene

- `.gitignore` excludes `node_modules`, `.next`, coverage, logs, local environment files, and generated artifacts.
- `.env.example` contains only `DEMO_MODE=true`. No real `.env` files are committed.
- `package-lock.json` is committed for reproducible installs with `npm ci`.
- Dependencies are kept minimal: `next`, `react`, `react-dom`, `lucide-react` (runtime); Tailwind, PostCSS, TypeScript, ESLint, Vitest (dev).
- No analytics, tracking, telemetry scripts, or third-party lookup services exist anywhere in this repository.

## If this ever becomes a real lookup product

Any future real provider integration would need **explicit provider authorization or a commercial agreement, documented user consent and a lawful basis for processing, a security and privacy review, retention/deletion policies, and full legal/compliance review** (including local telecom, banking, and data-protection rules). This demo intentionally contains **no instructions for integrating unofficial lookup services**, and unofficial OSINT/lookup APIs should not be used.

## License

Demo project — use it as a UI/UX and full-stack reference.