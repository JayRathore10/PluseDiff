"use client";

import { useState } from "react";
import type { DiffResponse } from "@/lib/types";

interface LatencyPanelProps {
  result: DiffResponse;
}

function formatSigned(val: number, unit: string): string {
  const sign = val > 0 ? "+" : "";
  return `${sign}${val}${unit}`;
}

function deltaBadgeClass(pct: number): string {
  if (pct > 50) {
    return "text-[#E06C75] bg-[#E06C75]/[0.12] border-[#E06C75]/[0.28]";
  }
  if (pct >= 20) {
    return "text-[#D19A66] bg-[#D19A66]/[0.12] border-[#D19A66]/[0.28]";
  }
  if (pct < 0) {
    return "text-[#6FB98F] bg-[#6FB98F]/[0.12] border-[#6FB98F]/[0.28]";
  }
  return "text-[#9BA3B0] bg-[#1A1F28] border-white/[0.08]";
}

export function LatencyPanel({ result }: LatencyPanelProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const { base, candidate, deltas } = result;

  const maxLatency = Math.max(
    1,
    ...base.samples.map((s) => s.latencyMs),
    ...candidate.samples.map((s) => s.latencyMs),
  );

  const hoveredBase =
    hoveredIndex !== null ? base.samples[hoveredIndex] : null;
  const hoveredCand =
    hoveredIndex !== null ? candidate.samples[hoveredIndex] : null;

  const rows = [
    {
      label: "p50 (Median)",
      baseVal: `${base.stats.p50}ms`,
      candVal: `${candidate.stats.p50}ms`,
      deltaLabel: `${formatSigned(deltas.p50Ms, "ms")} (${formatSigned(deltas.p50Pct, "%")})`,
      pct: deltas.p50Pct,
    },
    {
      label: "p95 (Tail)",
      baseVal: `${base.stats.p95}ms`,
      candVal: `${candidate.stats.p95}ms`,
      deltaLabel: `${formatSigned(deltas.p95Ms, "ms")} (${formatSigned(deltas.p95Pct, "%")})`,
      pct: deltas.p95Pct,
    },
    {
      label: "Min / Max",
      baseVal: `${base.stats.min} / ${base.stats.max}ms`,
      candVal: `${candidate.stats.min} / ${candidate.stats.max}ms`,
      deltaLabel: `avg ${candidate.stats.avg}ms`,
      pct: 0,
    },
    {
      label: "Success Rate",
      baseVal: `${base.stats.successRate}%`,
      candVal: `${candidate.stats.successRate}%`,
      deltaLabel: `${candidate.statusCodes.join(", ") || "ERR"}`,
      pct: candidate.stats.successRate < base.stats.successRate ? 100 : 0,
    },
  ];

  return (
    <div className="flex flex-col min-w-0 bg-[#0B0D10]">
      <div className="px-4 py-3 bg-[#12151B] border-b border-white/[0.08] flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#E6EAF0]">
          Latency Distribution &amp; Burst Telemetry
        </h2>
        <span className="text-xs font-mono tabular-nums text-[#6E7787]">
          n = {base.samples.length} requests
        </span>
      </div>

      <div className="border-b border-white/[0.08] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-white/[0.08] bg-[#12151B]/50">
              <th className="py-2 px-4 text-[11px] uppercase tracking-wider font-medium text-[#9BA3B0]">
                Percentile
              </th>
              <th className="py-2 px-3 text-[11px] uppercase tracking-wider font-medium text-[#9BA3B0] text-right">
                Base
              </th>
              <th className="py-2 px-3 text-[11px] uppercase tracking-wider font-medium text-[#9BA3B0] text-right">
                Candidate
              </th>
              <th className="py-2 px-4 text-[11px] uppercase tracking-wider font-medium text-[#9BA3B0] text-right">
                Delta
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.08]">
            {rows.map((row) => (
              <tr key={row.label} className="hover:bg-[#1A1F28]/60">
                <td className="py-2 px-4 text-[13px] text-[#E6EAF0] whitespace-nowrap">
                  {row.label}
                </td>
                <td className="py-2 px-3 font-mono text-xs tabular-nums text-[#9BA3B0] text-right whitespace-nowrap">
                  {row.baseVal}
                </td>
                <td className="py-2 px-3 font-mono text-xs tabular-nums text-[#E6EAF0] text-right whitespace-nowrap">
                  {row.candVal}
                </td>
                <td className="py-2 px-4 text-right whitespace-nowrap">
                  <span
                    className={`inline-block px-2 py-0.5 rounded border text-[11px] font-mono tabular-nums ${deltaBadgeClass(row.pct)}`}
                  >
                    {row.deltaLabel}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] uppercase tracking-wider text-[#9BA3B0]">
            Per-Request Burst Latency
          </span>
          <div className="flex items-center gap-4 text-xs text-[#9BA3B0]">
            <span className="inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-xs bg-[#6E7787]" />
              <span>Base</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-xs bg-[#4F8FF7]" />
              <span>Candidate</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-xs bg-[#E06C75]" />
              <span>Tail Spike</span>
            </span>
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded p-3">
          <div className="h-44 flex items-end gap-2">
            {base.samples.map((bSample, idx) => {
              const cSample = candidate.samples[idx];
              const basePct = Math.max(
                4,
                Math.round((bSample.latencyMs / maxLatency) * 100),
              );
              const candMs = cSample?.latencyMs ?? 0;
              const candPct = Math.max(
                4,
                Math.round((candMs / maxLatency) * 100),
              );
              const isSpike =
                candMs > Math.max(120, base.stats.p95 * 1.5) ||
                (cSample && !cSample.ok);

              return (
                <div
                  key={bSample.index}
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className="flex-1 h-full flex flex-col justify-end items-center gap-1 group cursor-default"
                >
                  <div className="w-full flex-1 flex items-end justify-center gap-1">
                    <div
                      style={{ height: `${basePct}%` }}
                      className="w-2 bg-[#6E7787]/70 group-hover:bg-[#9BA3B0] rounded-t-xs transition-colors duration-150 ease-out"
                    />
                    <div
                      style={{ height: `${candPct}%` }}
                      className={`w-2 rounded-t-xs transition-colors duration-150 ease-out ${
                        isSpike
                          ? "bg-[#E06C75]"
                          : "bg-[#4F8FF7] group-hover:bg-[#3B7AE0]"
                      }`}
                    />
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-[#6E7787] group-hover:text-[#E6EAF0]">
                    #{bSample.index}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-3 pt-2 border-t border-white/[0.08] flex items-center justify-between text-xs font-mono tabular-nums text-[#9BA3B0]">
            {hoveredBase && hoveredCand ? (
              <>
                <span>Request #{hoveredBase.index}</span>
                <span>
                  Base: {hoveredBase.latencyMs}ms ({hoveredBase.status ?? "ERR"})
                  {"  |  "}
                  Candidate: {hoveredCand.latencyMs}ms (
                  {hoveredCand.status ?? "ERR"})
                </span>
              </>
            ) : (
              <>
                <span>Hover a request bar to inspect sample</span>
                <span>Max: {maxLatency}ms</span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
