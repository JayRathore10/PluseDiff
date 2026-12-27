"use client";

import { useState } from "react";
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronRight,
  Loader2,
  Play,
} from "lucide-react";
import type { HttpMethod } from "@/lib/types";

interface RequestControlsProps {
  method: HttpMethod;
  baseUrl: string;
  candidateUrl: string;
  burstCount: number;
  headersText: string;
  bodyText: string;
  isLoading: boolean;
  onMethodChange: (method: HttpMethod) => void;
  onBaseUrlChange: (url: string) => void;
  onCandidateUrlChange: (url: string) => void;
  onBurstCountChange: (count: number) => void;
  onHeadersTextChange: (text: string) => void;
  onBodyTextChange: (text: string) => void;
  onSwapUrls: () => void;
  onRunDiff: () => void;
}

const METHODS: HttpMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE"];
const BURST_OPTIONS = [5, 10, 20] as const;

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F8FF7] focus-visible:ring-offset-1 focus-visible:ring-offset-[#0B0D10]";

export function RequestControls({
  method,
  baseUrl,
  candidateUrl,
  burstCount,
  headersText,
  bodyText,
  isLoading,
  onMethodChange,
  onBaseUrlChange,
  onCandidateUrlChange,
  onBurstCountChange,
  onHeadersTextChange,
  onBodyTextChange,
  onSwapUrls,
  onRunDiff,
}: RequestControlsProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  return (
    <section className="bg-[#12151B] border-b border-white/[0.08] px-4 py-3 shrink-0">
      <div className="flex flex-col lg:flex-row lg:items-center gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <select
            aria-label="HTTP Method"
            value={method}
            onChange={(e) => onMethodChange(e.target.value as HttpMethod)}
            className={`h-9 px-3 rounded bg-[#1A1F28] border border-white/[0.08] focus:border-white/[0.14] text-[13px] font-mono font-medium text-[#E6EAF0] shrink-0 transition-colors duration-150 ease-out ${focusRing}`}
          >
            {METHODS.map((m) => (
              <option key={m} value={m} className="bg-[#12151B] text-[#E6EAF0]">
                {m}
              </option>
            ))}
          </select>

          <div className="flex-1 min-w-0 flex items-center bg-[#1A1F28] border border-white/[0.08] focus-within:border-white/[0.14] rounded h-9 px-3 gap-2 transition-colors duration-150 ease-out">
            <span className="text-[11px] uppercase tracking-wider text-[#6E7787] shrink-0 select-none">
              Base
            </span>
            <input
              type="text"
              aria-label="Base URL"
              value={baseUrl}
              onChange={(e) => onBaseUrlChange(e.target.value)}
              placeholder="/api/mock/v1 or https://api.example.com/v1/orders"
              className={`w-full bg-transparent text-[13px] font-mono text-[#E6EAF0] placeholder:text-[#6E7787] focus:outline-none`}
            />
          </div>

          <button
            type="button"
            onClick={onSwapUrls}
            title="Swap Base and Candidate URLs"
            aria-label="Swap Base and Candidate URLs"
            className={`h-9 w-9 rounded bg-[#1A1F28] border border-white/[0.08] hover:border-white/[0.14] text-[#9BA3B0] hover:text-[#E6EAF0] flex items-center justify-center shrink-0 transition-colors duration-150 ease-out ${focusRing}`}
          >
            <ArrowLeftRight className="w-4 h-4" strokeWidth={1.5} />
          </button>

          <div className="flex-1 min-w-0 flex items-center bg-[#1A1F28] border border-white/[0.08] focus-within:border-white/[0.14] rounded h-9 px-3 gap-2 transition-colors duration-150 ease-out">
            <span className="text-[11px] uppercase tracking-wider text-[#6E7787] shrink-0 select-none">
              Cand
            </span>
            <input
              type="text"
              aria-label="Candidate URL"
              value={candidateUrl}
              onChange={(e) => onCandidateUrlChange(e.target.value)}
              placeholder="/api/mock/v2 or https://staging.example.com/v2/orders"
              className="w-full bg-transparent text-[13px] font-mono text-[#E6EAF0] placeholder:text-[#6E7787] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Burst request count"
            className="h-9 bg-[#1A1F28] border border-white/[0.08] rounded p-1 flex items-center gap-1"
          >
            <span className="text-[11px] uppercase tracking-wider text-[#6E7787] px-2 select-none">
              Burst
            </span>
            {BURST_OPTIONS.map((count) => {
              const active = burstCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => onBurstCountChange(count)}
                  className={`h-7 px-2 rounded text-xs font-mono tabular-nums transition-colors duration-150 ease-out ${
                    active
                      ? "bg-[#4F8FF7]/20 text-[#E6EAF0] border border-[#4F8FF7]/50"
                      : "text-[#9BA3B0] hover:text-[#E6EAF0] border border-transparent"
                  } ${focusRing}`}
                >
                  {count}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            aria-expanded={showAdvanced}
            className={`h-9 px-3 rounded bg-[#1A1F28] border border-white/[0.08] hover:border-white/[0.14] text-xs font-medium text-[#9BA3B0] hover:text-[#E6EAF0] inline-flex items-center gap-1 transition-colors duration-150 ease-out ${focusRing}`}
          >
            {showAdvanced ? (
              <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            )}
            <span>Headers / Body</span>
          </button>

          <button
            type="button"
            onClick={onRunDiff}
            disabled={isLoading}
            className={`h-9 px-4 rounded bg-[#4F8FF7] hover:bg-[#3B7AE0] disabled:opacity-60 disabled:cursor-not-allowed text-[#0B0D10] font-semibold text-xs inline-flex items-center gap-2 transition-colors duration-150 ease-out ${focusRing}`}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
            ) : (
              <Play className="w-3.5 h-3.5" strokeWidth={1.5} />
            )}
            <span>{isLoading ? "Running..." : "Run Diff"}</span>
          </button>
        </div>
      </div>

      {showAdvanced && (
        <div className="mt-3 pt-3 border-t border-white/[0.08] grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="headers-input"
              className="block text-[11px] uppercase tracking-wider text-[#9BA3B0] mb-1"
            >
              Request Headers (JSON)
            </label>
            <textarea
              id="headers-input"
              rows={3}
              value={headersText}
              onChange={(e) => onHeadersTextChange(e.target.value)}
              placeholder='{"Authorization": "Bearer ..."}'
              className={`w-full rounded bg-[#1A1F28] border border-white/[0.08] focus:border-white/[0.14] p-2 text-xs font-mono text-[#E6EAF0] placeholder:text-[#6E7787] transition-colors duration-150 ease-out ${focusRing}`}
            />
          </div>
          <div>
            <label
              htmlFor="body-input"
              className="block text-[11px] uppercase tracking-wider text-[#9BA3B0] mb-1"
            >
              Request Body (JSON, for POST/PUT/PATCH)
            </label>
            <textarea
              id="body-input"
              rows={3}
              value={bodyText}
              onChange={(e) => onBodyTextChange(e.target.value)}
              placeholder='{"order_id": "ord_9948102"}'
              className={`w-full rounded bg-[#1A1F28] border border-white/[0.08] focus:border-white/[0.14] p-2 text-xs font-mono text-[#E6EAF0] placeholder:text-[#6E7787] transition-colors duration-150 ease-out ${focusRing}`}
            />
          </div>
        </div>
      )}
    </section>
  );
}
