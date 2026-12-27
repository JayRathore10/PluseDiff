"use client";

import { useEffect } from "react";
import { Trash2, X } from "lucide-react";
import type { SavedRun, Verdict } from "@/lib/types";

interface HistoryDrawerProps {
  isOpen: boolean;
  runs: SavedRun[];
  activeRunId: string | null;
  onClose: () => void;
  onSelectRun: (run: SavedRun) => void;
  onClearHistory: () => void;
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F8FF7] focus-visible:ring-offset-1 focus-visible:ring-offset-[#0B0D10]";

const VERDICT_BADGE: Record<Verdict, string> = {
  FAIL: "text-[#E06C75] bg-[#E06C75]/[0.12] border-[#E06C75]/[0.28]",
  WARN: "text-[#D19A66] bg-[#D19A66]/[0.12] border-[#D19A66]/[0.28]",
  PASS: "text-[#6FB98F] bg-[#6FB98F]/[0.12] border-[#6FB98F]/[0.28]",
};

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function HistoryDrawer({
  isOpen,
  runs,
  activeRunId,
  onClose,
  onSelectRun,
  onClearHistory,
}: HistoryDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-[#0B0D10]/50" onClick={onClose}>
      <aside
        aria-label="Run History"
        className="w-full max-w-md h-full bg-[#12151B] border-l border-white/[0.08] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-12 px-4 border-b border-white/[0.08] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[#E6EAF0]">
              Run History
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#6E7787]">
              ({runs.length}/10)
            </span>
          </div>
          <div className="flex items-center gap-2">
            {runs.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className={`h-7 px-2 rounded text-xs font-medium text-[#E06C75] hover:bg-[#E06C75]/[0.12] border border-transparent hover:border-[#E06C75]/[0.28] inline-flex items-center gap-1 transition-colors duration-150 ease-out ${focusRing}`}
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Clear History</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close history drawer"
              className={`h-7 w-7 rounded bg-[#1A1F28] border border-white/[0.08] hover:border-white/[0.14] text-[#9BA3B0] hover:text-[#E6EAF0] inline-flex items-center justify-center transition-colors duration-150 ease-out ${focusRing}`}
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-white/[0.08]">
          {runs.length === 0 ? (
            <div className="p-6 text-xs text-[#9BA3B0] max-w-[65ch]">
              No saved runs yet. Execute a diff to store up to 10 recent runs in
              localStorage.
            </div>
          ) : (
            runs.map((run) => {
              const isActive = run.id === activeRunId;
              return (
                <button
                  key={run.id}
                  type="button"
                  onClick={() => {
                    onSelectRun(run);
                    onClose();
                  }}
                  className={`w-full text-left p-3 flex flex-col gap-2 transition-colors duration-150 ease-out hover:bg-[#1A1F28] ${
                    isActive ? "bg-[#1A1F28]/80" : "bg-transparent"
                  } ${focusRing}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] uppercase tracking-wider font-mono tabular-nums ${VERDICT_BADGE[run.verdict]}`}
                      >
                        {run.verdict}
                      </span>
                      <span className="text-xs font-mono text-[#9BA3B0]">
                        {run.request.method} &middot; {run.request.burstCount}x
                      </span>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-[#6E7787]">
                      {formatTime(run.timestamp)}
                    </span>
                  </div>

                  <div className="text-xs font-mono text-[#E6EAF0] truncate">
                    {run.request.baseUrl}
                  </div>
                  <div className="text-xs font-mono text-[#9BA3B0] truncate">
                    &rarr; {run.request.candidateUrl}
                  </div>

                  <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-[#6E7787]">
                    <span>{run.summary.breakingCount} breaking</span>
                    <span>
                      p95: {run.candidateStats.p95}ms (
                      {run.deltas.p95Pct > 0 ? "+" : ""}
                      {run.deltas.p95Pct}%)
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
