import type { DiffResponse } from "./types";

function formatSigned(val: number, unit: string): string {
  const sign = val > 0 ? "+" : "";
  return `${sign}${val}${unit}`;
}

export function generateGithubActionsYaml(result: DiffResponse): string {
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
          BASE_URL: "${request.baseUrl}"
          CANDIDATE_URL: "${request.candidateUrl}"
          BURST_COUNT: "${request.burstCount}"
          HTTP_METHOD: "${request.method}"
        run: |
          RESPONSE=$(curl -sf -X POST "https://your-pulsediff-host.example.com/api/diff" \\
            -H "Content-Type: application/json" \\
            -d "{
              \\"baseUrl\\": \\"\${BASE_URL}\\",
              \\"candidateUrl\\": \\"\${CANDIDATE_URL}\\",
              \\"method\\": \\"\${HTTP_METHOD}\\",
              \\"burstCount\\": \${BURST_COUNT}
            }")

          VERDICT=$(echo "$RESPONSE" | jq -r '.verdict')
          BREAKING=$(echo "$RESPONSE" | jq -r '.summary.breakingCount')
          P95_DELTA=$(echo "$RESPONSE" | jq -r '.deltas.p95Pct')

          echo "PulseDiff Verdict: $VERDICT (Breaking: $BREAKING, p95 delta: \${P95_DELTA}%)"
          if [ "$VERDICT" = "FAIL" ]; then
            echo "API regression gate failed."
            exit 1
          fi`;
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
