# MASTER PROMPT: Build PulseDiff (API Contract & Latency Regression Workbench)

## 1. Role & Mission
Act as a Principal Full-Stack Engineer and Design Systems Architect. Build **PulseDiff**, a developer-first web application that compares two HTTP API endpoints (`Base / v1` vs. `Candidate / v2`) using server-side burst requests to detect **breaking JSON schema regressions** and **p50/p95 tail latency spikes**, then outputs a pass/warn/fail verdict plus copyable GitHub Actions CI YAML and PR Markdown reports.

You are operating under a **strict 3-hour hackathon constraint**. Execute in **4 sequential phases**. Complete and verify each phase before starting the next. Write complete, runnable TypeScript—zero `// TODO` stubs, zero dead buttons, zero mock-only UI traps.

---

## 2. Tech Stack & Scope Boundaries
- **Framework:** Next.js (App Router) + TypeScript (`strict: true`) + Tailwind CSS
- **Icons:** `lucide-react` ONLY (`strokeWidth={1.5}` globally). Zero emojis anywhere in UI or copy.
- **Fonts:** `IBM Plex Sans` (UI sans) + `JetBrains Mono` (URLs, JSON paths, code, metrics) via `next/font/google`. **DO NOT import or use Inter.**
- **Charts:** Lightweight, crisp custom SVG/HTML visualizations (avoid bulky charting libraries that fight dark-mode hairlines or break SSR).
- **Persistence:** Zero database. Stateless server-side API runner; store the last 10 diff runs in browser `localStorage`.
- **Self-Contained Demo:** Include built-in `/api/mock/v1` and `/api/mock/v2` endpoints so the live demo works reliably offline or on restricted Wi-Fi, while supporting any real public HTTP endpoint.

---

## 3. Non-Negotiable UI & Design System (20 Anti-AI-Slop Rules)

Every component must strictly obey these rules. Violating any rule is a build defect.

### Color & Surface
1. **No neon gradients:** Zero purple-to-indigo or cyan-to-blue gradients. Neutrals do 90% of the work; use ONE restrained accent color (`#4F8FF7` muted cobalt, hover `#3B7AE0`) strictly for primary CTA and active focus/tab indicators.
2. **Layered dark surfaces (never pure black):**
   - Canvas background: `#0B0D10`
   - Secondary surface / workbench panels: `#12151B`
   - Elevated interactive surface / inputs / hover rows: `#1A1F28`
   - Primary text: `#E6EAF0` (contrast > 13:1 on `#0B0D10`)
   - Secondary text: `#9BA3B0` (contrast > 6.5:1 on `#12151B`)
   - Muted metadata: `#6E7787` (use only for secondary metadata/hints >= 4.5:1)
3. **Desaturated status colors:** Never use `#FF0000`, `#00FF00`, or `#FFFF00`.
   - Breaking / Fail: text `#E06C75`, tint `rgba(224, 108, 117, 0.12)`, border `rgba(224, 108, 117, 0.28)`
   - Warning / Regression: text `#D19A66`, tint `rgba(209, 154, 102, 0.12)`, border `rgba(209, 154, 102, 0.28)`
   - Safe / Pass: text `#6FB98F`, tint `rgba(111, 185, 143, 0.12)`, border `rgba(111, 185, 143, 0.28)`
4. **No glassmorphism spam:** Zero `backdrop-blur` or glowing borders on dashboard panels or rows. Reserve `backdrop-blur-md` strictly for the floating CI Export modal overlay.
5. **Hairline border hierarchy:** Use `1px solid rgba(255, 255, 255, 0.08)` (`border-white/[0.08]`) for structural dividers and `border-white/[0.14]` on focused/active controls. Zero heavy drop shadows or thick colored borders.

### Layout & Hierarchy
6. **Kill the centered 3-card cliché:** No hero banner, no centered marketing headline, no 3-column feature cards. Open straight into a functional, asymmetric **developer workbench**:
   - Top bar (`h-12`): Brand wordmark + quick preset trigger + Run History toggle + Export CI button.
   - Request Control Strip: Full-width compact bar for Method, Base URL, Candidate URL, Burst Count (`5 | 10 | 20`), Headers/Body collapsible toggle, and primary **Run Diff** button.
   - Verdict Strip: Full-width horizontal summary ribbon with PASS/WARN/FAIL status and 4 tabular KPI readouts separated by vertical hairlines (not separate cards).
   - Main Asymmetric Split (`lg:grid-cols-12`): Left 7 cols = **Schema Diff Table** (with filter tabs & raw JSON split toggle). Right 5 cols = **Latency Distribution & Burst Telemetry**.
7. **Stop wrapping everything in cards:** Do not nest cards inside cards. Separate sections with crisp 1px hairline borders, background elevation shifts (`#0B0D10` vs `#12151B`), and clean alignment.
8. **Tool-grade information density:** Compact table rows (`h-9` / `py-2`), scannable monospace columns, crisp alignment, minimal wasted vertical space so the entire workbench fits cleanly on a standard `1440×900` laptop screen.
9. **Tabular numerals everywhere:** Apply `tabular-nums` (`font-variant-numeric: tabular-nums`) to every latency figure, percentage delta, byte size, HTTP status code, timestamp, and request index.
10. **Strict 4px/8px spacing scale:** Only use Tailwind standard 4px/8px increments (`p-2`, `p-3`, `p-4`, `p-6`, `gap-2`, `gap-3`, `gap-4`, `gap-6`). Zero arbitrary pixel values like `p-[13px]` or `gap-[22px]`.

### Typography
11. **Distinctive font pairing:** `IBM Plex Sans` for UI labels/copy and `JetBrains Mono` for endpoints, JSON paths, types, numeric metrics, and exported YAML/Markdown.
12. **Decisive type scale & weight contrast:**
    - Primary numeric KPIs: `text-xl font-semibold tracking-tight font-mono tabular-nums text-[#E6EAF0]`
    - Section headings: `text-sm font-semibold text-[#E6EAF0]`
    - Body / Table cells: `text-[13px] font-normal text-[#E6EAF0]`
    - Secondary notes: `text-xs text-[#9BA3B0]`
13. **Cap line length:** Any prose description, explanation, or empty/error message must use `max-w-[65ch]`.
14. **Micro-labels sparingly:** No uppercase tracked-out eyebrow labels above headings. Use `text-[11px] uppercase tracking-wider text-[#9BA3B0]` strictly for table column headers and badge metadata.

### Copy, Icons & Data
15. **Delete robotic filler copy:** Zero hype ("Supercharge", "Seamless", "Next-gen", "Unlock"). Every label states what it does: `Run Diff`, `Load Demo Preset`, `Compare Raw JSON`, `Copy GitHub Actions YAML`, `Retry Request`.
16. **Single icon family & weight:** `lucide-react` exclusively at `strokeWidth={1.5}`, sized consistently (`w-3.5 h-3.5` inline, `w-4 h-4` controls). Zero emojis.
17. **Realistic mock data:** Never use "John Doe", "Lorem ipsum", or `1,234,567`. Use realistic e-commerce settlement/order payloads with irregular ISO timestamps (`2026-12-27T07:14:22.418Z`), realistic customer names (e.g., `"Meera Deshmukh"`, `"Karanveer Gill"`), long product titles, `0` discount edge cases, and `null` tracking numbers.

### Interaction & Polish
18. **Empty, Loading, and Error states first:**
    - **Empty state:** Clean workspace prompt explaining what PulseDiff checks (`max-w-[65ch]`) with a direct `Load v1 vs v2 Demo` button and a quick-fill real public API example.
    - **Loading state:** Deterministic skeleton rows in the schema table and latency bars + live status text (`Sending 10 parallel requests to Base and Candidate...`).
    - **Error state:** Actionable inline error banner handling invalid URLs, CORS/network failures, 5s timeouts, and non-JSON responses (e.g., HTML 502 pages), always paired with a `Retry` action.
19. **Fast, purposeful motion:** Transitions strictly `transition-colors duration-150 ease-out`. Zero hover scale bounces (`hover:scale-*`), zero floating blobs, zero pulse animations on static cards.
20. **Keyboard accessibility & contrast:** Every button, input, tab, and row action requires `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F8FF7] focus-visible:ring-offset-1 focus-visible:ring-offset-[#0B0D10]`. Support `Cmd/Ctrl + Enter` to trigger Run Diff.

---

## 4. Target Directory Architecture

```text
src/
├── app/
│   ├── layout.tsx                  # IBM Plex Sans + JetBrains Mono, #0B0D10 canvas
│   ├── globals.css                 # Surface tokens, tabular-nums utility, scrollbars
│   ├── page.tsx                    # Asymmetric PulseDiff workbench
│   └── api/
│       ├── diff/route.ts           # POST burst runner + schema diff + metrics + verdict
│       └── mock/
│           ├── v1/route.ts         # Stable baseline orders API (~40–55ms)
│           └── v2/route.ts         # Regressed candidate API (breaking schema + p95 tail spike)
├── lib/
│   ├── types.ts                    # Shared strict TypeScript contracts
│   ├── schemaDiff.ts               # Recursive JSON type-tree inference + breaking/warn/safe differ
│   ├── metrics.ts                  # p50/p95/min/max, byte delta, success rate, PASS/WARN/FAIL engine
│   └── exports.ts                  # GitHub Actions YAML & PR Markdown comment generators
└── components/
    ├── TopBar.tsx                  # Compact header + Demo Preset + History + CI Export buttons
    ├── RequestControls.tsx         # URL inputs, method, burst count, collapsible headers/body
    ├── VerdictStrip.tsx            # PASS/WARN/FAIL badge + 4 tabular KPI columns
    ├── SchemaDiffPanel.tsx         # Severity filter tabs, compact path diff table, raw JSON view
    ├── LatencyPanel.tsx            # p50/p95 delta comparison + per-request SVG/bar latency chart
    ├── ExportModal.tsx             # Floating backdrop-blur modal with YAML & PR Markdown + Copy
    └── HistoryDrawer.tsx           # localStorage run history list with 1-click reload


    5. Phased Execution Plan (Target: < 3 Hours)

Execute one phase at a time. At the end of each phase, report what files were created/updated and confirm the verification gate passed before continuing.
PHASE 1 (0:00 – 0:25): Scaffold, Design Tokens & Realistic Mock APIs

Deliverables:

    Configure layout.tsx (IBM Plex Sans + JetBrains Mono CSS variables) and globals.css with exact surface hexes, subtle hairline utilities, and clean dark scrollbars.

    Create src/lib/types.ts defining DiffRequest, DiffResponse, SchemaChange (severity: 'breaking' | 'warning' | 'safe', path, baseType, candidateType, reason), LatencyStats, BurstSample, and SavedRun.

    Build src/app/api/mock/v1/route.ts (35–55ms latency, HTTP 200) returning a realistic order settlement payload (orders[], customer.tier, pricing.total as number, pricing.discount as 0, shipment.tracking_id as string | null, irregular timestamps).

    Build src/app/api/mock/v2/route.ts intentionally introducing a realistic regression suite:

        Breaking (Removed): Drops customer.tier.

        Breaking (Type Change): Serializes orders[].pricing.total as a "4299.50" string instead of a number.

        Breaking (Nullability): Turns non-null orders[].currency into null.

        Safe (Added): Adds metadata.served_by_region: "ap-south-1" and orders[].tax_breakdown.

        Tail Latency Bug: 70% of requests respond in 45–60ms (so p50 looks normal), while 30% of requests stall for 220–290ms (causing a clear p95 regression).
        Verification Gate 1: Run npm run dev and verify curl -s http://localhost:3000/api/mock/v1 and /v2 return valid JSON with realistic data.

PHASE 2 (0:25 – 1:15): Core Diff Engine, Metrics & Burst Proxy Route

Deliverables:

    src/lib/schemaDiff.ts:

        Infer recursive type trees for arbitrary JSON (string, number, boolean, null, array<...>, object, union types across array elements).

        Diff Base tree vs. Candidate tree and classify every difference:

            breaking: key removed, primitive type mismatch, non-null became null, array <-> object switch.

            warning: array became empty when Base had items, or optional key nullability widened.

            safe: new key added.

        Return concise, concrete human reasons (e.g., Type changed from number to string; strict parsers and arithmetic will fail.).

    src/lib/metrics.ts:

        Compute min, p50, p95, max, avg, successRate, and payloadBytes from burst samples.

        Compute percentage deltas and determine overall verdict:

            FAIL if any breaking schema change exists, HTTP status regressed (e.g., 2xx -> 4xx/5xx), or p95 regressed > 50% (and > 40ms absolute delta).

            WARN if warning schema changes exist, p95 regressed 20%–50%, or payload size grew > 30%.

            PASS otherwise.

    src/lib/exports.ts:

        Generate a copy-ready .github/workflows/pulsediff.yml step and a clean Markdown PR comment table populated with the actual run's URLs, verdict, breaking paths, and latency numbers.

    src/app/api/diff/route.ts:

        Validate inputs (baseUrl, candidateUrl, method, burstCount clamped 1–20, optional headers & body). Allow relative paths starting with /api/mock/ by resolving against request origin; validate full http:// or https:// URLs.

        Execute burstCount requests against Base and Candidate using fetch + performance.now() + 5000ms AbortController timeout.

        Safely handle non-JSON responses, timeouts, and network failures without crashing (return structured error details per endpoint).
        Verification Gate 2: Test POST /api/diff via curl comparing /api/mock/v1 and /api/mock/v2 with burstCount: 10. Confirm verdict: "FAIL", exact breaking paths detected, and p95 spike accurately calculated.

PHASE 3 (1:15 – 2:20): Asymmetric Developer Workbench UI

Deliverables:

    TopBar.tsx & RequestControls.tsx:

        Compact top bar (h-12, #12151B, bottom hairline) with monochrome PulseDiff wordmark, Load Demo Preset, History (N), and Export CI.

        Full-width control strip with Method dropdown, Base URL input, Swap URLs icon button, Candidate URL input, segmented Burst selector (5 | 10 | 20), optional Headers/Body drawer toggle, and primary Run Diff button (Cmd/Ctrl + Enter shortcut).

    VerdictStrip.tsx:

        Crisp horizontal summary strip displaying the desaturated FAIL / WARN / PASS badge alongside 4 hairline-divided tabular KPI metrics: Breaking Changes, p50 Latency (delta), p95 Latency (delta), and Payload Size (delta).

    SchemaDiffPanel.tsx (Left 7 columns):

        Header with filter tabs (All, Breaking, Warnings, Safe with counts) + toggle to switch between Schema Diff table and Raw JSON side-by-side comparison.

        Dense, scannable table (Path, Base, Candidate, Severity, Impact) using monospace paths and desaturated badges.

    LatencyPanel.tsx (Right 5 columns):

        Side-by-side p50 vs p95 comparison table (tabular numbers, delta pill) + a clean custom SVG/HTML per-request burst latency bar chart showing every individual request (#1–#10) for Base vs. Candidate so tail spikes are immediately visible on hover.
        Verification Gate 3: Load http://localhost:3000, click Load Demo Preset -> Run Diff. Verify asymmetric grid alignment, zero horizontal scroll at 1440px, tabular numbers, zero neon gradients, and zero nested card clutter.

PHASE 4 (2:20 – 2:50): States, CI Export Modal, History & Final Audit

Deliverables:

    Empty, Loading, and Error States:

        First-load empty workbench with concise explanation (max-w-[65ch]), 1-click Run Built-in v1 vs v2 Demo, and 1-click Test Public JSONPlaceholder API preset.

        Skeleton loaders matching exact table row heights and chart bars during burst execution.

        Crisp error banner for malformed URLs, timeouts, unreachable hosts, or non-JSON responses with a Retry button.

    ExportModal.tsx:

        Floating modal using backdrop-blur-md bg-[#0B0D10]/70 (the ONLY frosted overlay in the app), featuring two tabs (GitHub Actions YAML and PR Comment Markdown), syntax-clean monospace preview, and 1-click Copy button with 150ms feedback confirmation (Copied).

    HistoryDrawer.tsx:

        Persists up to 10 runs in localStorage; clicking a past run restores its URLs, verdict, schema diff, and latency metrics instantaneously; includes Clear History.

    Final 20-Rule & Build Audit:

        Run npm run build and fix all TypeScript/ESLint errors.

        Audit every interactive element for focus-visible rings, strokeWidth={1.5} Lucide consistency, zero emojis, zero Inter font references, and tabular-nums alignment.
        Verification Gate 4: Clean npm run build with zero errors + full click-through of Empty -> Demo Preset -> Fail Verdict -> Raw JSON Toggle -> Export YAML Copy -> History Restore -> Real External URL test.
