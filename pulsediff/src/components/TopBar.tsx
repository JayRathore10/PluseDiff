"use client";

import { Activity, Download, History, Play } from "lucide-react";

interface TopBarProps {
  historyCount: number;
  hasResult: boolean;
  onLoadDemo: () => void;
  onToggleHistory: () => void;
  onOpenExport: () => void;
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F8FF7] focus-visible:ring-offset-1 focus-visible:ring-offset-[#0B0D10]";

export function TopBar({
  historyCount,
  hasResult,
  onLoadDemo,
  onToggleHistory,
  onOpenExport,
}: TopBarProps) {
  return (
    <header className="h-12 bg-[#12151B] border-b border-white/[0.08] px-4 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 text-[#E6EAF0]">
          <Activity className="w-4 h-4 text-[#4F8FF7]" strokeWidth={1.5} />
          <span className="text-sm font-semibold tracking-tight">
            PulseDiff
          </span>
        </div>
        <span className="hidden sm:inline-block h-4 w-px bg-white/[0.08]" />
        <span className="hidden sm:inline-block text-xs text-[#6E7787]">
          API Contract &amp; Latency Regression Workbench
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onLoadDemo}
          className={`h-8 px-3 rounded text-xs font-medium text-[#E6EAF0] bg-[#1A1F28] border border-white/[0.08] hover:border-white/[0.14] hover:bg-[#1A1F28]/80 transition-colors duration-150 ease-out inline-flex items-center gap-2 ${focusRing}`}
        >
          <Play className="w-3.5 h-3.5 text-[#9BA3B0]" strokeWidth={1.5} />
          <span>Load Demo Preset</span>
        </button>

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
