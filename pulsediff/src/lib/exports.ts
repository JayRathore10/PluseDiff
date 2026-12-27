import type { DiffResponse } from "./types";

function formatSigned(val: number, unit: string): string {
  const sign = val > 0 ? "+" : "";
  return `${sign}${val}${unit}`;
}

function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(2)} KB`;
}

export function formatCiTextReport(
  result: DiffResponse,
  failOnWarn = false,
): string {
  const { request, base, candidate, deltas, summary, schemaChanges, verdict } =
    result;
  const isBlocked = verdict === "FAIL" || (failOnWarn && verdict === "WARN");
  const baseStatuses = base.statusCodes.join(",") || "ERR";
  const candStatuses = candidate.statusCodes.join(",") || "ERR";

  const lines: string[] = [
    `PULSEDIFF CI GATE - [${verdict}]`,
    `Base:      ${request.baseUrl}`,
    `Candidate: ${request.candidateUrl}`,
    `Burst:     ${request.burstCount} requests | Status: ${baseStatuses} -> ${candStatuses}`,
    "------------------------------------------------------------",
    `LATENCY    p50: ${base.stats.p50}ms -> ${candidate.stats.p50}ms (${formatSigned(deltas.p50Pct, "%")})   p95: ${base.stats.p95}ms -> ${candidate.stats.p95}ms (${formatSigned(deltas.p95Pct, "%")})`,
    `PAYLOAD    ${formatKb(base.stats.payloadBytes)} -> ${formatKb(candidate.stats.payloadBytes)} (${formatSigned(deltas.payloadPct, "%")})`,
    "------------------------------------------------------------",
    `SCHEMA CHANGES (${summary.breakingCount} breaking, ${summary.warningCount} warnings, ${summary.safeCount} safe)`,
  ];

  if (schemaChanges.length === 0) {
    lines.push("  (none)");
  } else {
    for (const change of schemaChanges) {
      const tag = `[${change.severity.toUpperCase()}]`.padEnd(11);
      const path = change.path.padEnd(28);
      const baseType =
        change.baseType === "missing" ? "(added)" : change.baseType;
      const candType =
        change.candidateType === "missing" ? "(removed)" : change.candidateType;
      lines.push(`  ${tag}${path} ${baseType} -> ${candType}`);
    }
  }

  lines.push("------------------------------------------------------------");
  if (isBlocked) {
    lines.push("GATE RESULT: BLOCKED (exit 22 via curl --fail-with-body)");
  } else if (verdict === "WARN") {
    lines.push("GATE RESULT: PASSED WITH WARNINGS (exit 0)");
  } else {
    lines.push("GATE RESULT: PASSED (exit 0)");
  }

  return lines.join("\n");
}

export function generateTerminalGateCommand(params: {
  origin: string;
  baseUrl: string;
  candidateUrl: string;
  method: string;
  burstCount: number;
  shell: "bash" | "powershell";
}): string {
  const { origin, baseUrl, candidateUrl, method, burstCount, shell } = params;
  const endpoint = `${origin}/api/diff?format=ci`;
  const payload = JSON.stringify({
    baseUrl,
    candidateUrl,
    method,
    burstCount,
  });

  if (shell === "powershell") {
    const escaped = payload.replace(/"/g, '\\"');
    return `curl.exe --fail-with-body -sS -X POST "${endpoint}" -H "Content-Type: application/json" -d '${escaped}'`;
  }

  return [
    `curl --fail-with-body -sS -X POST "${endpoint}" \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -d '${payload}'`,
  ].join("\n");
}

export function generateGithubActionsYaml(
  result: DiffResponse,
  origin = "http://localhost:3000",
): string {
  const { request } = result;
  return `name: PulseDiff API Contract & Latency Gate

on:
  pull_request:
    branches: [main]

jobs:
  pulsediff-gate:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Run PulseDiff Contract & p95 Gate
        env:
          PULSEDIFF_ORIGIN: \${{ secrets.PULSEDIFF_URL }}
          BASE_URL: "${request.baseUrl}"
          CANDIDATE_URL: "${request.candidateUrl}"
          BURST_COUNT: "${request.burstCount}"
          HTTP_METHOD: "${request.method}"
        run: |
          TARGET_ORIGIN="\${PULSEDIFF_ORIGIN:-${origin}}"
          curl --fail-with-body -sS -X POST "\${TARGET_ORIGIN}/api/diff?format=ci" \\
            -H "Content-Type: application/json" \\
            -d "{
              \\"baseUrl\\": \\"\${BASE_URL}\\",
              \\"candidateUrl\\": \\"\${CANDIDATE_URL}\\",
              \\"method\\": \\"\${HTTP_METHOD}\\",
              \\"burstCount\\": \${BURST_COUNT}
            }"`;
}

export function generatePrMarkdown(result: DiffResponse): string {
  const {
    verdict,
    request,
    base,
    candidate,
    deltas,
    summary,
    schemaChanges,
    verdictReasons,
  } = result;

  const breakingRows = schemaChanges
    .filter((c) => c.severity === "breaking")
    .map(
      (c) =>
        `| \`${c.path}\` | \`${c.baseType}\` | \`${c.candidateType}\` | ${c.reason} |`,
    );

  const breakingSection =
    breakingRows.length > 0
      ? [
          "### Breaking Schema Changes",
          "| Path | Base | Candidate | Impact |",
          "| :--- | :--- | :--- | :--- |",
          ...breakingRows,
        ].join("\n")
      : "### Breaking Schema Changes\nNone detected.";

  const reasonsList = verdictReasons.map((r) => `- ${r}`).join("\n");

  return `## PulseDiff Report — Verdict: **${verdict}**

- **Method:** \`${request.method}\` (Burst: \`${request.burstCount}\` requests/endpoint)
- **Base:** \`${request.baseUrl}\`
- **Candidate:** \`${request.candidateUrl}\`

### Latency & Payload Summary
| Metric | Base | Candidate | Delta |
| :--- | ---: | ---: | ---: |
| **p50 Latency** | ${base.stats.p50} ms | ${candidate.stats.p50} ms | ${formatSigned(deltas.p50Ms, " ms")} (${formatSigned(deltas.p50Pct, "%")}) |
| **p95 Latency** | ${base.stats.p95} ms | ${candidate.stats.p95} ms | ${formatSigned(deltas.p95Ms, " ms")} (${formatSigned(deltas.p95Pct, "%")}) |
| **Payload Size** | ${base.stats.payloadBytes} B | ${candidate.stats.payloadBytes} B | ${formatSigned(deltas.payloadBytes, " B")} (${formatSigned(deltas.payloadPct, "%")}) |
| **Success Rate** | ${base.stats.successRate}% | ${candidate.stats.successRate}% | ${summary.breakingCount} breaking / ${summary.warningCount} warn / ${summary.safeCount} safe |

${breakingSection}

### Gate Reasons
${reasonsList}`;
}
