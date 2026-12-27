import type {
  BurstSample,
  DiffSummary,
  EndpointResult,
  HeaderDiffSummary,
  LatencyDeltas,
  LatencyStats,
  SchemaChange,
  Verdict,
} from "./types";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil(p * sorted.length) - 1),
  );
  return round2(sorted[idx]);
}

export function computeLatencyStats(samples: BurstSample[]): LatencyStats {
  if (samples.length === 0) {
    return {
      min: 0,
      p50: 0,
      p95: 0,
      max: 0,
      avg: 0,
      successRate: 0,
      payloadBytes: 0,
    };
  }

  const latencies = samples.map((s) => s.latencyMs).sort((a, b) => a - b);
  const sum = latencies.reduce((acc, v) => acc + v, 0);
  const okCount = samples.filter((s) => s.ok).length;
  const bytesSum = samples.reduce((acc, s) => acc + s.bytes, 0);

  return {
    min: round2(latencies[0]),
    p50: percentile(latencies, 0.5),
    p95: percentile(latencies, 0.95),
    max: round2(latencies[latencies.length - 1]),
    avg: round2(sum / latencies.length),
    successRate: round2((okCount / samples.length) * 100),
    payloadBytes: Math.round(bytesSum / samples.length),
  };
}

function pctDelta(baseVal: number, candVal: number): number {
  if (baseVal === 0) {
    return candVal === 0 ? 0 : 100;
  }
  return round2(((candVal - baseVal) / baseVal) * 100);
}

export function computeDeltas(
  base: LatencyStats,
  candidate: LatencyStats,
): LatencyDeltas {
  return {
    p50Ms: round2(candidate.p50 - base.p50),
    p50Pct: pctDelta(base.p50, candidate.p50),
    p95Ms: round2(candidate.p95 - base.p95),
    p95Pct: pctDelta(base.p95, candidate.p95),
    payloadBytes: candidate.payloadBytes - base.payloadBytes,
    payloadPct: pctDelta(base.payloadBytes, candidate.payloadBytes),
  };
}

export function summarizeChanges(changes: SchemaChange[]): DiffSummary {
  let breakingCount = 0;
  let warningCount = 0;
  let safeCount = 0;

  for (const c of changes) {
    if (c.severity === "breaking") breakingCount++;
    else if (c.severity === "warning") warningCount++;
    else safeCount++;
  }

  return {
    breakingCount,
    warningCount,
    safeCount,
    totalChanges: changes.length,
  };
}

export function evaluateVerdict(
  base: EndpointResult,
  candidate: EndpointResult,
  summary: DiffSummary,
  deltas: LatencyDeltas,
  headerSummary?: HeaderDiffSummary,
): { verdict: Verdict; verdictReasons: string[] } {
  const failReasons: string[] = [];
  const warnReasons: string[] = [];

  if (base.error) {
    failReasons.push(`Base endpoint error: ${base.error}`);
  }
  if (candidate.error) {
    failReasons.push(`Candidate endpoint error: ${candidate.error}`);
  }

  if (summary.breakingCount > 0) {
    failReasons.push(
      `${summary.breakingCount} breaking schema ${summary.breakingCount === 1 ? "change" : "changes"} detected.`,
    );
  }

  if (headerSummary && headerSummary.breaking > 0) {
    failReasons.push(
      `${headerSummary.breaking} breaking HTTP ${headerSummary.breaking === 1 ? "header change" : "header changes"} detected.`,
    );
  }

  const baseHas2xx = base.statusCodes.some((s) => s >= 200 && s < 300);
  const candHasErrorStatus = candidate.statusCodes.some((s) => s >= 400);
  if (
    (baseHas2xx && candHasErrorStatus) ||
    candidate.stats.successRate < base.stats.successRate
  ) {
    failReasons.push(
      `HTTP success rate regressed from ${base.stats.successRate}% to ${candidate.stats.successRate}%.`,
    );
  }

  if (deltas.p95Pct > 50 && deltas.p95Ms > 40) {
    failReasons.push(
      `p95 tail latency regressed +${deltas.p95Pct}% (+${deltas.p95Ms}ms).`,
    );
  } else if (deltas.p95Pct >= 20 && deltas.p95Pct <= 50) {
    warnReasons.push(
      `p95 latency increased +${deltas.p95Pct}% (+${deltas.p95Ms}ms).`,
    );
  }

  if (summary.warningCount > 0) {
    warnReasons.push(
      `${summary.warningCount} schema ${summary.warningCount === 1 ? "warning" : "warnings"} detected.`,
    );
  }

  if (deltas.payloadPct > 30) {
    warnReasons.push(
      `Payload size grew +${deltas.payloadPct}% (+${deltas.payloadBytes} B).`,
    );
  }

  if (headerSummary && headerSummary.warning > 0) {
    warnReasons.push(
      `${headerSummary.warning} HTTP header ${headerSummary.warning === 1 ? "regression" : "regressions"} detected.`,
    );
  }

  if (failReasons.length > 0) {
    return { verdict: "FAIL", verdictReasons: [...failReasons, ...warnReasons] };
  }

  if (warnReasons.length > 0) {
    return { verdict: "WARN", verdictReasons: warnReasons };
  }

  return {
    verdict: "PASS",
    verdictReasons: [
      "Zero breaking schema changes and latency within threshold.",
    ],
  };
}
