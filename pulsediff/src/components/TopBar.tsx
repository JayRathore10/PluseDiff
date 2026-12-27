"use client";

import { Activity, Download, History } from "lucide-react";

export type DemoScenario = "fail" | "warn" | "pass";

interface TopBarProps {
  historyCount: number;
  hasResult: boolean;
  isLoading: boolean;
  activeScenario: DemoScenario | null;
  onRunScenario: (scenario: DemoScenario) => void;
  onToggleHistory: () => void;
  onOpenExport: () => void;
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F8FF7] focus-visible:ring-offset-1 focus-visible:ring-offset-[#0B0D10]";

const SCENARIOS: {
  id: DemoScenario;
  label: string;
  dotClass: string;
}[] = [
  { id: "fail", label: "Fail", dotClass: "bg-[#E06C75]" },
  { id: "warn", label: "Warn", dotClass: "bg-[#D19A66]" },
  { id: "pass", label: "Pass", dotClass: "bg-[#6FB98F]" },
];

export function TopBar({
  historyCount,
  hasResult,
  isLoading,
  activeScenario,
  onRunScenario,
  onToggleHistory,
  onOpenExport,
}: TopBarProps) {
  return (
    <header className="h-12 bg-[#12151B] border-b border-white/[0.08] px-4 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 text-[#E6EAF0] shrink-0">
          <Activity className="w-4 h-4 text-[#4F8FF7]" strokeWidth={1.5} />
          <span className="text-sm font-semibold tracking-tight">
            PulseDiff
          </span>
        </div>
        <span className="hidden md:inline-block h-4 w-px bg-white/[0.08]" />
        <span className="hidden md:inline-block text-xs text-[#6E7787] truncate">
          API Contract &amp; Latency Regression Workbench
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <div
          role="group"
          aria-label="Demo scenario presets"
          className="h-8 bg-[#0B0D10] border border-white/[0.08] rounded p-1 hidden sm:flex items-center gap-1"
        >
          <span className="text-[11px] uppercase tracking-wider text-[#6E7787] px-2 select-none">
            Demo
          </span>
          {SCENARIOS.map((scenario) => {
            const active = activeScenario === scenario.id;
            return (
              <button
                key={scenario.id}
                type="button"
                disabled={isLoading}
                onClick={() => onRunScenario(scenario.id)}
                className={`h-6 px-2 rounded text-xs font-medium inline-flex items-center gap-1.5 border transition-colors duration-150 ease-out disabled:opacity-50 disabled:cursor-not-allowed ${
                  active
                    ? "bg-[#1A1F28] text-[#E6EAF0] border-white/[0.14]"
                    : "bg-transparent text-[#9BA3B0] hover:text-[#E6EAF0] border-transparent hover:bg-[#1A1F28]/60"
                } ${focusRing}`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${scenario.dotClass}`}
                />
                <span>{scenario.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleHistory}
          className={`h-8 px-3 rounded text-xs font-medium text-[#9BA3B0] hover:text-[#E6EAF0] bg-transparent border border-white/[0.08] hover:border-white/[0.14] hover:bg-[#1A1F28] transition-colors duration-150 ease-out inline-flex items-center gap-2 tabular-nums ${focusRing}`}
        >
          <History className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>History ({historyCount})</span>
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          disabled={!hasResult}
          className={`h-8 px-3 rounded text-xs font-medium transition-colors duration-150 ease-out inline-flex items-center gap-2 border ${
            hasResult
              ? "text-[#E6EAF0] bg-[#1A1F28] border-white/[0.08] hover:border-white/[0.14]"
              : "text-[#6E7787] bg-transparent border-white/[0.08] opacity-50 cursor-not-allowed"
          } ${focusRing}`}
        >
          <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Export CI</span>
        </button>
      </div>
    </header>
  );
}
