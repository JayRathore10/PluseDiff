"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { AlertCircle, Globe } from "lucide-react";
import { ExportModal } from "@/components/ExportModal";
import { HistoryDrawer } from "@/components/HistoryDrawer";
import { LatencyPanel } from "@/components/LatencyPanel";
import { RequestControls } from "@/components/RequestControls";
import { SchemaDiffPanel } from "@/components/SchemaDiffPanel";
import { type DemoScenario, TopBar } from "@/components/TopBar";
import { VerdictStrip } from "@/components/VerdictStrip";
import type { DiffResponse, HttpMethod, SavedRun } from "@/lib/types";

const DEMO_BASE_URL = "/api/mock/v1";
const DEMO_CANDIDATE_URL = "/api/mock/v2?scenario=fail";
const PUBLIC_BASE_URL = "https://jsonplaceholder.typicode.com/posts/1";
const PUBLIC_CANDIDATE_URL = "https://jsonplaceholder.typicode.com/posts/2";
const HISTORY_STORAGE_KEY = "pulsediff_history_v1";
const HISTORY_EVENT = "pulsediff-history-change";
const MAX_HISTORY_ITEMS = 10;
const EMPTY_HISTORY: SavedRun[] = [];

let cachedHistoryRaw: string | null = null;
let cachedHistoryParsed: SavedRun[] = EMPTY_HISTORY;

function subscribeHistory(onStoreChange: () => void): () => void {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(HISTORY_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(HISTORY_EVENT, onStoreChange);
  };
}

function getHistorySnapshot(): SavedRun[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw === cachedHistoryRaw) {
      return cachedHistoryParsed;
    }
    cachedHistoryRaw = raw;
    if (!raw) {
      cachedHistoryParsed = EMPTY_HISTORY;
      return cachedHistoryParsed;
    }
    const parsed = JSON.parse(raw) as SavedRun[];
    cachedHistoryParsed = Array.isArray(parsed)
      ? parsed.slice(0, MAX_HISTORY_ITEMS)
      : EMPTY_HISTORY;
    return cachedHistoryParsed;
  } catch {
    return EMPTY_HISTORY;
  }
}

function getServerHistorySnapshot(): SavedRun[] {
  return EMPTY_HISTORY;
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F8FF7] focus-visible:ring-offset-1 focus-visible:ring-offset-[#0B0D10]";

function LoadingWorkbenchSkeleton({ burstCount }: { burstCount: number }) {
  const skeletonRows = Array.from({ length: 6 }, (_, i) => i);
  const skeletonBars = Array.from({ length: burstCount }, (_, i) => i);

  return (
    <main className="flex-1 flex flex-col min-h-0">
      <section className="bg-[#0B0D10] border-b border-white/[0.08] px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="h-6 w-16 rounded bg-[#1A1F28] border border-white/[0.08]" />
          <span className="text-xs font-mono tabular-nums text-[#9BA3B0]">
            Sending {burstCount} parallel requests to Base and Candidate...
          </span>
        </div>
        <div className="hidden sm:grid grid-cols-4 gap-6">
          {[0, 1, 2, 3].map((k) => (
            <div key={k} className="h-8 w-24 rounded bg-[#12151B]" />
          ))}
        </div>
      </section>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        <div className="lg:col-span-7 lg:border-r border-white/[0.08] flex flex-col">
          <div className="px-4 py-3 bg-[#12151B] border-b border-white/[0.08]">
            <div className="h-4 w-44 rounded bg-[#1A1F28]" />
          </div>
          <div className="divide-y divide-white/[0.08]">
            {skeletonRows.map((row) => (
              <div
                key={row}
                className="h-9 px-4 flex items-center justify-between gap-4"
              >
                <div className="h-3 w-40 rounded bg-[#1A1F28]" />
                <div className="h-3 w-16 rounded bg-[#12151B]" />
                <div className="h-3 w-16 rounded bg-[#12151B]" />
                <div className="h-4 w-20 rounded bg-[#1A1F28]" />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col">
          <div className="px-4 py-3 bg-[#12151B] border-b border-white/[0.08]">
            <div className="h-4 w-48 rounded bg-[#1A1F28]" />
          </div>
          <div className="p-4">
            <div className="bg-[#12151B] border border-white/[0.08] rounded p-3 h-48 flex items-end gap-2">
              {skeletonBars.map((bar) => (
                <div
                  key={bar}
                  className="flex-1 flex items-end justify-center gap-1 h-full"
                >
                  <div
                    className="w-2 bg-[#1A1F28] rounded-t-xs"
                    style={{ height: `${30 + ((bar * 13) % 45)}%` }}
                  />
                  <div
                    className="w-2 bg-[#1A1F28] rounded-t-xs"
                    style={{ height: `${40 + ((bar * 19) % 50)}%` }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function HomePage() {
  const [method, setMethod] = useState<HttpMethod>("GET");
  const [baseUrl, setBaseUrl] = useState(DEMO_BASE_URL);
  const [candidateUrl, setCandidateUrl] = useState(DEMO_CANDIDATE_URL);
  const [burstCount, setBurstCount] = useState(10);
  const [headersText, setHeadersText] = useState("");
  const [bodyText, setBodyText] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<DiffResponse | null>(null);

  const history = useSyncExternalStore(
    subscribeHistory,
    getHistorySnapshot,
    getServerHistorySnapshot,
  );
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  const persistHistory = useCallback((runs: SavedRun[]) => {
    try {
      const next = runs.slice(0, MAX_HISTORY_ITEMS);
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(HISTORY_EVENT));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const runDiff = useCallback(
    async (overrideBase?: string, overrideCand?: string) => {
      const targetBase = overrideBase ?? baseUrl;
      const targetCand = overrideCand ?? candidateUrl;

      let parsedHeaders: Record<string, string> | undefined;
      if (headersText.trim()) {
        try {
          parsedHeaders = JSON.parse(headersText) as Record<string, string>;
        } catch {
          setErrorMessage(
            "Invalid JSON in Request Headers. Fix syntax or clear the field.",
          );
          return;
        }
      }

      setIsLoading(true);
      setErrorMessage(null);

      try {
        const res = await fetch("/api/diff", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            baseUrl: targetBase,
            candidateUrl: targetCand,
            method,
            burstCount,
            headers: parsedHeaders,
            body: bodyText.trim() ? bodyText : undefined,
          }),
        });

        const data = (await res.json()) as DiffResponse | { error?: string };
        if (!res.ok) {
          setErrorMessage(
            "error" in data && data.error
              ? data.error
              : `Request failed with HTTP ${res.status}.`,
          );
          return;
        }

        const diffResult = data as DiffResponse;
        setResult(diffResult);

        if (diffResult.base.error || diffResult.candidate.error) {
          const errs = [
            diffResult.base.error ? `Base: ${diffResult.base.error}` : null,
            diffResult.candidate.error
              ? `Candidate: ${diffResult.candidate.error}`
              : null,
          ]
            .filter(Boolean)
            .join(" | ");
          setErrorMessage(errs);
        }

        const savedEntry: SavedRun = {
          id: diffResult.id,
          timestamp: diffResult.timestamp,
          request: diffResult.request,
          verdict: diffResult.verdict,
          verdictReasons: diffResult.verdictReasons,
          summary: diffResult.summary,
          deltas: diffResult.deltas,
          baseStats: diffResult.base.stats,
          candidateStats: diffResult.candidate.stats,
          response: diffResult,
        };
        persistHistory([savedEntry, ...history].slice(0, MAX_HISTORY_ITEMS));
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Failed to reach PulseDiff runner.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [
      baseUrl,
      bodyText,
      burstCount,
      candidateUrl,
      headersText,
      history,
      method,
      persistHistory,
    ],
  );

  const handleRunScenario = useCallback(
    (scenario: DemoScenario) => {
      const targetCand = `/api/mock/v2?scenario=${scenario}`;
      setMethod("GET");
      setBaseUrl(DEMO_BASE_URL);
      setCandidateUrl(targetCand);
      setBurstCount(10);
      setHeadersText("");
      setBodyText("");
      void runDiff(DEMO_BASE_URL, targetCand);
    },
    [runDiff],
  );

  const activeScenario: DemoScenario | null =
    baseUrl === DEMO_BASE_URL && candidateUrl === "/api/mock/v2?scenario=pass"
      ? "pass"
      : baseUrl === DEMO_BASE_URL &&
          candidateUrl === "/api/mock/v2?scenario=warn"
        ? "warn"
        : baseUrl === DEMO_BASE_URL &&
            (candidateUrl === "/api/mock/v2?scenario=fail" ||
              candidateUrl === "/api/mock/v2")
          ? "fail"
          : null;

  const handleLoadPublicPreset = useCallback(() => {
    setMethod("GET");
    setBaseUrl(PUBLIC_BASE_URL);
    setCandidateUrl(PUBLIC_CANDIDATE_URL);
    setBurstCount(10);
    setHeadersText("");
    setBodyText("");
    void runDiff(PUBLIC_BASE_URL, PUBLIC_CANDIDATE_URL);
  }, [runDiff]);

  const handleSelectHistoryRun = useCallback((run: SavedRun) => {
    setMethod(run.request.method);
    setBaseUrl(run.request.baseUrl);
    setCandidateUrl(run.request.candidateUrl);
    setBurstCount(run.request.burstCount);
    setHeadersText(
      run.request.headers ? JSON.stringify(run.request.headers, null, 2) : "",
    );
    setBodyText(run.request.body ?? "");
    setErrorMessage(null);
    setResult(run.response);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        if (!isLoading) {
          void runDiff();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isLoading, runDiff]);

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0D10] text-[#E6EAF0]">
      <TopBar
        historyCount={history.length}
        hasResult={result !== null}
        isLoading={isLoading}
        activeScenario={activeScenario}
        onRunScenario={handleRunScenario}
        onToggleHistory={() => setIsHistoryOpen((v) => !v)}
        onOpenExport={() => setIsExportOpen(true)}
      />

      <RequestControls
        method={method}
        baseUrl={baseUrl}
        candidateUrl={candidateUrl}
        burstCount={burstCount}
        headersText={headersText}
        bodyText={bodyText}
        isLoading={isLoading}
        onMethodChange={setMethod}
        onBaseUrlChange={setBaseUrl}
        onCandidateUrlChange={setCandidateUrl}
        onBurstCountChange={setBurstCount}
        onHeadersTextChange={setHeadersText}
        onBodyTextChange={setBodyText}
        onSwapUrls={() => {
          setBaseUrl(candidateUrl);
          setCandidateUrl(baseUrl);
        }}
        onRunDiff={() => void runDiff()}
      />

      {errorMessage && (
        <div className="bg-[#E06C75]/[0.12] border-b border-[#E06C75]/[0.28] px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[#E06C75] max-w-[65ch]">
            <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => void runDiff()}
            className={`h-7 px-3 rounded text-xs font-medium text-[#E6EAF0] bg-[#1A1F28] border border-white/[0.14] hover:bg-[#12151B] transition-colors duration-150 ease-out shrink-0 ${focusRing}`}
          >
            Retry Request
          </button>
        </div>
      )}

      {isLoading ? (
        <LoadingWorkbenchSkeleton burstCount={burstCount} />
      ) : result ? (
        <main className="flex-1 flex flex-col min-h-0">
          <VerdictStrip result={result} />
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
            <div className="lg:col-span-7 flex flex-col min-w-0">
              <SchemaDiffPanel result={result} />
            </div>
            <div className="lg:col-span-5 flex flex-col min-w-0">
              <LatencyPanel result={result} />
            </div>
          </div>
        </main>
      ) : (
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-[65ch] w-full bg-[#12151B] border border-white/[0.08] rounded p-6 flex flex-col gap-4">
            <h1 className="text-sm font-semibold text-[#E6EAF0]">
              Ready to compare Base vs. Candidate endpoints
            </h1>
            <p className="text-xs text-[#9BA3B0] leading-relaxed">
              PulseDiff sends parallel burst requests to both endpoints, infers
              recursive JSON type contracts, and surfaces breaking schema
              regressions alongside p50/p95 tail latency spikes.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => handleRunScenario("fail")}
                className={`h-9 px-3 rounded bg-[#4F8FF7] hover:bg-[#3B7AE0] text-[#0B0D10] font-semibold text-xs inline-flex items-center gap-2 transition-colors duration-150 ease-out disabled:opacity-50 ${focusRing}`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#E06C75]" />
                <span>Run Fail Demo</span>
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => handleRunScenario("warn")}
                className={`h-9 px-3 rounded bg-[#1A1F28] border border-white/[0.08] hover:border-white/[0.14] text-[#E6EAF0] font-medium text-xs inline-flex items-center gap-2 transition-colors duration-150 ease-out disabled:opacity-50 ${focusRing}`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#D19A66]" />
                <span>Run Warn Demo</span>
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => handleRunScenario("pass")}
                className={`h-9 px-3 rounded bg-[#1A1F28] border border-white/[0.08] hover:border-white/[0.14] text-[#E6EAF0] font-medium text-xs inline-flex items-center gap-2 transition-colors duration-150 ease-out disabled:opacity-50 ${focusRing}`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#6FB98F]" />
                <span>Run Pass Demo</span>
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={handleLoadPublicPreset}
                className={`h-9 px-3 rounded bg-[#1A1F28] border border-white/[0.08] hover:border-white/[0.14] text-[#9BA3B0] hover:text-[#E6EAF0] font-medium text-xs inline-flex items-center gap-2 transition-colors duration-150 ease-out disabled:opacity-50 ${focusRing}`}
              >
                <Globe className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Test Public JSONPlaceholder API</span>
              </button>
              <span className="text-xs font-mono text-[#6E7787] ml-1">
                Ctrl/Cmd + Enter
              </span>
            </div>
          </div>
        </main>
      )}

      <ExportModal
        result={result}
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
      />

      <HistoryDrawer
        isOpen={isHistoryOpen}
        runs={history}
        activeRunId={result?.id ?? null}
        onClose={() => setIsHistoryOpen(false)}
        onSelectRun={handleSelectHistoryRun}
        onClearHistory={() => persistHistory([])}
      />
    </div>
  );
}
