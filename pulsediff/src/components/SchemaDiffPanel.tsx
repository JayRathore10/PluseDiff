"use client";

import { useMemo, useState } from "react";
import { Code2, Table2 } from "lucide-react";
import type { ChangeSeverity, DiffResponse, SchemaChange } from "@/lib/types";

interface SchemaDiffPanelProps {
  result: DiffResponse;
}

type FilterTab = "all" | ChangeSeverity;

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F8FF7] focus-visible:ring-offset-1 focus-visible:ring-offset-[#0B0D10]";

const SEVERITY_BADGE: Record<ChangeSeverity, string> = {
  breaking:
    "text-[#E06C75] bg-[#E06C75]/[0.12] border-[#E06C75]/[0.28]",
  warning:
    "text-[#D19A66] bg-[#D19A66]/[0.12] border-[#D19A66]/[0.28]",
  safe: "text-[#6FB98F] bg-[#6FB98F]/[0.12] border-[#6FB98F]/[0.28]",
};

function formatJson(value: unknown, fallback: string | null): string {
  if (value !== null && value !== undefined) {
    return JSON.stringify(value, null, 2);
  }
  return fallback ?? "// No response body captured";
}

export function SchemaDiffPanel({ result }: SchemaDiffPanelProps) {
  const [filter, setFilter] = useState<FilterTab>("all");
  const [viewMode, setViewMode] = useState<"diff" | "raw">("diff");

  const filteredChanges = useMemo<SchemaChange[]>(() => {
    if (filter === "all") return result.schemaChanges;
    return result.schemaChanges.filter((c) => c.severity === filter);
  }, [filter, result.schemaChanges]);

  const tabs: { id: FilterTab; label: string; count: number }[] = [
    { id: "all", label: "All", count: result.summary.totalChanges },
    { id: "breaking", label: "Breaking", count: result.summary.breakingCount },
    { id: "warning", label: "Warnings", count: result.summary.warningCount },
    { id: "safe", label: "Safe", count: result.summary.safeCount },
  ];

  return (
    <div className="flex flex-col min-w-0 bg-[#0B0D10] lg:border-r border-white/[0.08]">
      <div className="px-4 py-3 bg-[#12151B] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold text-[#E6EAF0]">
            Schema Contract Diff
          </h2>
          <div className="flex items-center gap-1">
            {tabs.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFilter(tab.id);
                    setViewMode("diff");
                  }}
                  className={`h-7 px-2 rounded text-xs font-medium inline-flex items-center gap-1 transition-colors duration-150 ease-out border ${
                    active && viewMode === "diff"
                      ? "bg-[#4F8FF7]/15 text-[#E6EAF0] border-[#4F8FF7]/50"
                      : "text-[#9BA3B0] hover:text-[#E6EAF0] bg-transparent border-transparent hover:bg-[#1A1F28]"
                  } ${focusRing}`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono tabular-nums text-[11px] text-[#6E7787]">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            setViewMode((prev) => (prev === "diff" ? "raw" : "diff"))
          }
          className={`h-7 px-3 rounded text-xs font-medium border inline-flex items-center gap-2 transition-colors duration-150 ease-out ${
            viewMode === "raw"
              ? "bg-[#4F8FF7]/15 text-[#E6EAF0] border-[#4F8FF7]/50"
              : "bg-[#1A1F28] text-[#9BA3B0] hover:text-[#E6EAF0] border-white/[0.08] hover:border-white/[0.14]"
          } ${focusRing}`}
        >
          {viewMode === "raw" ? (
            <>
              <Table2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Schema Table</span>
            </>
          ) : (
            <>
              <Code2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Compare Raw JSON</span>
            </>
          )}
        </button>
      </div>

      {viewMode === "diff" ? (
        <div className="overflow-x-auto flex-1">
          {filteredChanges.length === 0 ? (
            <div className="p-6 text-xs text-[#9BA3B0] max-w-[65ch]">
              No schema differences match the current filter.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#12151B]/50">
                  <th className="py-2 px-4 text-[11px] uppercase tracking-wider font-medium text-[#9BA3B0]">
                    Path
                  </th>
                  <th className="py-2 px-3 text-[11px] uppercase tracking-wider font-medium text-[#9BA3B0]">
                    Base
                  </th>
                  <th className="py-2 px-3 text-[11px] uppercase tracking-wider font-medium text-[#9BA3B0]">
                    Candidate
                  </th>
                  <th className="py-2 px-3 text-[11px] uppercase tracking-wider font-medium text-[#9BA3B0]">
                    Severity
                  </th>
                  <th className="py-2 px-4 text-[11px] uppercase tracking-wider font-medium text-[#9BA3B0]">
                    Impact
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08]">
                {filteredChanges.map((change) => (
                  <tr
                    key={`${change.severity}-${change.path}`}
                    className="hover:bg-[#1A1F28]/60 transition-colors duration-150 ease-out"
                  >
                    <td className="py-2 px-4 font-mono text-[13px] text-[#E6EAF0] whitespace-nowrap">
                      {change.path}
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-[#9BA3B0] whitespace-nowrap">
                      {change.baseType}
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-[#E6EAF0] whitespace-nowrap">
                      {change.candidateType}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded border text-[11px] uppercase tracking-wider font-mono ${SEVERITY_BADGE[change.severity]}`}
                      >
                        {change.severity}
                      </span>
                    </td>
                    <td className="py-2 px-4 text-xs text-[#9BA3B0] max-w-[65ch]">
                      {change.reason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/[0.08] flex-1 min-h-0">
          <div className="flex flex-col min-w-0">
            <div className="px-4 py-2 bg-[#12151B]/60 border-b border-white/[0.08] flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-wider text-[#9BA3B0]">
                Base Payload
              </span>
              <span className="text-[11px] font-mono tabular-nums text-[#6E7787]">
                {result.base.stats.payloadBytes} B
              </span>
            </div>
            <pre className="p-4 text-xs font-mono text-[#E6EAF0] overflow-auto max-h-[420px] leading-relaxed">
              {formatJson(result.base.sampleBody, result.base.rawBodyPreview)}
            </pre>
          </div>
          <div className="flex flex-col min-w-0">
            <div className="px-4 py-2 bg-[#12151B]/60 border-b border-white/[0.08] flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-wider text-[#9BA3B0]">
                Candidate Payload
              </span>
              <span className="text-[11px] font-mono tabular-nums text-[#6E7787]">
                {result.candidate.stats.payloadBytes} B
              </span>
            </div>
            <pre className="p-4 text-xs font-mono text-[#E6EAF0] overflow-auto max-h-[420px] leading-relaxed">
              {formatJson(
                result.candidate.sampleBody,
                result.candidate.rawBodyPreview,
              )}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
