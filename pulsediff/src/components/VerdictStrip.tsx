"use client";

import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import type { DiffResponse, Verdict } from "@/lib/types";

interface VerdictStripProps {
  result: DiffResponse;
}

const VERDICT_STYLE: Record<
  Verdict,
  {
    bg: string;
    border: string;
    text: string;
    label: string;
  }
> = {
  FAIL: {
    bg: "bg-[#E06C75]/[0.12]",
    border: "border-[#E06C75]/[0.28]",
    text: "text-[#E06C75]",
    label: "FAIL",
  },
  WARN: {
    bg: "bg-[#D19A66]/[0.12]",
    border: "border-[#D19A66]/[0.28]",
    text: "text-[#D19A66]",
    label: "WARN",
  },
  PASS: {
    bg: "bg-[#6FB98F]/[0.12]",
    border: "border-[#6FB98F]/[0.28]",
    text: "text-[#6FB98F]",
    label: "PASS",
  },
};

function VerdictIcon({ verdict }: { verdict: Verdict }) {
  if (verdict === "FAIL") {
    return <XCircle className="w-4 h-4 text-[#E06C75]" strokeWidth={1.5} />;
  }
  if (verdict === "WARN") {
    return (
      <AlertTriangle className="w-4 h-4 text-[#D19A66]" strokeWidth={1.5} />
    );
  }
  return (
    <CheckCircle2 className="w-4 h-4 text-[#6FB98F]" strokeWidth={1.5} />
  );
}

function formatSigned(value: number, suffix: string): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value}${suffix}`;
}

function deltaTone(pct: number): string {
  if (pct > 50) return "text-[#E06C75]";
  if (pct >= 20) return "text-[#D19A66]";
  if (pct < 0) return "text-[#6FB98F]";
  return "text-[#9BA3B0]";
}

export function VerdictStrip({ result }: VerdictStripProps) {
  const style = VERDICT_STYLE[result.verdict];
  const { summary, base, candidate, deltas, verdictReasons } = result;

  return (
    <section className="bg-[#0B0D10] border-b border-white/[0.08] px-4 py-3 shrink-0">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start lg:items-center gap-3 min-w-0">
          <div
            className={`px-3 py-1 rounded border inline-flex items-center gap-2 shrink-0 ${style.bg} ${style.border}`}
          >
            <VerdictIcon verdict={result.verdict} />
            <span
              className={`text-xs font-mono font-semibold tracking-wider tabular-nums ${style.text}`}
            >
              {style.label}
            </span>
          </div>
          <p className="text-xs text-[#9BA3B0] max-w-[65ch] truncate">
            {verdictReasons[0] ?? "Comparison complete."}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08] shrink-0">
          <div className="px-4 py-1 first:pl-0">
            <div className="text-[11px] uppercase tracking-wider text-[#9BA3B0]">
              Breaking Changes
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span
                className={`text-xl font-semibold tracking-tight font-mono tabular-nums ${
                  summary.breakingCount > 0
                    ? "text-[#E06C75]"
                    : "text-[#E6EAF0]"
                }`}
              >
                {summary.breakingCount}
              </span>
              <span className="text-xs font-mono tabular-nums text-[#6E7787]">
                {summary.warningCount} warn / {summary.safeCount} safe
              </span>
            </div>
          </div>

          <div className="px-4 py-1">
            <div className="text-[11px] uppercase tracking-wider text-[#9BA3B0]">
              p50 Latency
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-semibold tracking-tight font-mono tabular-nums text-[#E6EAF0]">
                {candidate.stats.p50}ms
              </span>
              <span
                className={`text-xs font-mono tabular-nums ${deltaTone(deltas.p50Pct)}`}
              >
                {formatSigned(deltas.p50Pct, "%")}
              </span>
            </div>
          </div>

          <div className="px-4 py-1">
            <div className="text-[11px] uppercase tracking-wider text-[#9BA3B0]">
              p95 Latency
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-semibold tracking-tight font-mono tabular-nums text-[#E6EAF0]">
                {candidate.stats.p95}ms
              </span>
              <span
                className={`text-xs font-mono tabular-nums ${deltaTone(deltas.p95Pct)}`}
              >
                {formatSigned(deltas.p95Pct, "%")}
              </span>
            </div>
          </div>

          <div className="px-4 py-1 last:pr-0">
            <div className="text-[11px] uppercase tracking-wider text-[#9BA3B0]">
              Payload Size
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-semibold tracking-tight font-mono tabular-nums text-[#E6EAF0]">
                {candidate.stats.payloadBytes} B
              </span>
              <span className="text-xs font-mono tabular-nums text-[#9BA3B0]">
                {formatSigned(deltas.payloadBytes, " B")} (
                {base.stats.payloadBytes} B)
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
