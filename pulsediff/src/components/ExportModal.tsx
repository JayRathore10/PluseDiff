"use client";

import { useEffect, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileCode2,
  FileText,
  Terminal,
  X,
} from "lucide-react";
import {
  formatCiTextReport,
  generateGithubActionsYaml,
  generatePrMarkdown,
  generateTerminalGateCommand,
} from "@/lib/exports";
import type { DiffResponse } from "@/lib/types";

interface ExportModalProps {
  result: DiffResponse | null;
  isOpen: boolean;
  onClose: () => void;
}

type ExportTab = "yaml" | "markdown" | "terminal";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F8FF7] focus-visible:ring-offset-1 focus-visible:ring-offset-[#0B0D10]";

export function ExportModal({ result, isOpen, onClose }: ExportModalProps) {
  const [activeTab, setActiveTab] = useState<ExportTab>("yaml");
  const [shell, setShell] = useState<"bash" | "powershell">("bash");
  const [showPreview, setShowPreview] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !result) return null;

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000";

  const content =
    activeTab === "yaml"
      ? generateGithubActionsYaml(result, origin)
      : activeTab === "markdown"
        ? generatePrMarkdown(result)
        : generateTerminalGateCommand({
            origin,
            baseUrl: result.request.baseUrl,
            candidateUrl: result.request.candidateUrl,
            method: result.request.method,
            burstCount: result.request.burstCount,
            shell,
          });

  const copyLabel =
    activeTab === "yaml"
      ? "Copy GitHub Actions YAML"
      : activeTab === "markdown"
        ? "Copy PR Markdown"
        : "Copy Command";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const gatePillClass =
    result.verdict === "FAIL"
      ? "text-[#E06C75] bg-[#E06C75]/[0.12] border-[#E06C75]/[0.28]"
      : result.verdict === "WARN"
        ? "text-[#D19A66] bg-[#D19A66]/[0.12] border-[#D19A66]/[0.28]"
        : "text-[#6FB98F] bg-[#6FB98F]/[0.12] border-[#6FB98F]/[0.28]";

  const gatePillText =
    result.verdict === "FAIL"
      ? "Expected: HTTP 422 · Exit 22 (Blocked)"
      : "Expected: HTTP 200 · Exit 0 (Allowed)";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Export CI Configuration"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0D10]/70 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-[#12151B] border border-white/[0.14] rounded flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-sm font-semibold text-[#E6EAF0]">
              Export CI Gate &amp; PR Report
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("yaml");
                  setCopied(false);
                }}
                className={`h-7 px-3 rounded text-xs font-medium inline-flex items-center gap-2 border transition-colors duration-150 ease-out ${
                  activeTab === "yaml"
                    ? "bg-[#4F8FF7]/15 text-[#E6EAF0] border-[#4F8FF7]/50"
                    : "text-[#9BA3B0] hover:text-[#E6EAF0] border-transparent hover:bg-[#1A1F28]"
                } ${focusRing}`}
              >
                <FileCode2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>GitHub Actions YAML</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("markdown");
                  setCopied(false);
                }}
                className={`h-7 px-3 rounded text-xs font-medium inline-flex items-center gap-2 border transition-colors duration-150 ease-out ${
                  activeTab === "markdown"
                    ? "bg-[#4F8FF7]/15 text-[#E6EAF0] border-[#4F8FF7]/50"
                    : "text-[#9BA3B0] hover:text-[#E6EAF0] border-transparent hover:bg-[#1A1F28]"
                } ${focusRing}`}
              >
                <FileText className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>PR Comment</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("terminal");
                  setCopied(false);
                }}
                className={`h-7 px-3 rounded text-xs font-medium inline-flex items-center gap-2 border transition-colors duration-150 ease-out ${
                  activeTab === "terminal"
                    ? "bg-[#4F8FF7]/15 text-[#E6EAF0] border-[#4F8FF7]/50"
                    : "text-[#9BA3B0] hover:text-[#E6EAF0] border-transparent hover:bg-[#1A1F28]"
                } ${focusRing}`}
              >
                <Terminal className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Terminal Gate</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className={`h-8 px-3 rounded text-xs font-semibold inline-flex items-center gap-2 transition-colors duration-150 ease-out ${
                copied
                  ? "bg-[#6FB98F]/[0.12] text-[#6FB98F] border border-[#6FB98F]/[0.28]"
                  : "bg-[#4F8FF7] hover:bg-[#3B7AE0] text-[#0B0D10]"
              } ${focusRing}`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{copyLabel}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close export modal"
              className={`h-8 w-8 rounded bg-[#1A1F28] border border-white/[0.08] hover:border-white/[0.14] text-[#9BA3B0] hover:text-[#E6EAF0] inline-flex items-center justify-center transition-colors duration-150 ease-out ${focusRing}`}
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <div className="p-4 overflow-auto bg-[#0B0D10] flex flex-col gap-3">
          {activeTab === "terminal" && (
            <>
              <p className="text-xs text-[#9BA3B0] max-w-[65ch]">
                Calls <code className="font-mono text-[#E6EAF0]">POST /api/diff?format=ci</code> and returns HTTP 422 on FAIL, forcing <code className="font-mono text-[#E6EAF0]">curl --fail-with-body</code> to exit with code 22 and block CI.
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  role="group"
                  aria-label="Target shell"
                  className="bg-[#12151B] border border-white/[0.08] rounded p-1 inline-flex items-center gap-1"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setShell("bash");
                      setCopied(false);
                    }}
                    className={`h-7 px-3 rounded text-xs font-medium transition-colors duration-150 ease-out border ${
                      shell === "bash"
                        ? "bg-[#4F8FF7]/15 text-[#E6EAF0] border-[#4F8FF7]/50"
                        : "text-[#9BA3B0] hover:text-[#E6EAF0] border-transparent"
                    } ${focusRing}`}
                  >
                    Bash / CI
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShell("powershell");
                      setCopied(false);
                    }}
                    className={`h-7 px-3 rounded text-xs font-medium transition-colors duration-150 ease-out border ${
                      shell === "powershell"
                        ? "bg-[#4F8FF7]/15 text-[#E6EAF0] border-[#4F8FF7]/50"
                        : "text-[#9BA3B0] hover:text-[#E6EAF0] border-transparent"
                    } ${focusRing}`}
                  >
                    PowerShell
                  </button>
                </div>

                <span
                  className={`px-2 py-1 rounded border text-[11px] font-mono tabular-nums ${gatePillClass}`}
                >
                  {gatePillText}
                </span>
              </div>
            </>
          )}

          <pre className="p-3 rounded bg-[#12151B] border border-white/[0.08] text-xs font-mono text-[#E6EAF0] leading-relaxed whitespace-pre-wrap break-all">
            {content}
          </pre>

          {activeTab === "terminal" && (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setShowPreview((v) => !v)}
                aria-expanded={showPreview}
                className={`self-start h-7 px-2 rounded text-xs font-medium text-[#9BA3B0] hover:text-[#E6EAF0] bg-[#12151B] border border-white/[0.08] hover:border-white/[0.14] inline-flex items-center gap-1 transition-colors duration-150 ease-out ${focusRing}`}
              >
                {showPreview ? (
                  <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                )}
                <span>Preview CI Output</span>
              </button>

              {showPreview && (
                <pre className="p-3 rounded bg-[#12151B] border border-white/[0.08] text-xs font-mono tabular-nums text-[#E6EAF0] leading-relaxed overflow-x-auto whitespace-pre">
                  {formatCiTextReport(result)}
                </pre>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
