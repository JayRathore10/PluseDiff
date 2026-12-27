"use client";

import { useEffect, useState } from "react";
import { Check, Copy, FileCode2, FileText, X } from "lucide-react";
import {
  generateGithubActionsYaml,
  generatePrMarkdown,
} from "@/lib/exports";
import type { DiffResponse } from "@/lib/types";

interface ExportModalProps {
  result: DiffResponse | null;
  isOpen: boolean;
  onClose: () => void;
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F8FF7] focus-visible:ring-offset-1 focus-visible:ring-offset-[#0B0D10]";

export function ExportModal({ result, isOpen, onClose }: ExportModalProps) {
  const [activeTab, setActiveTab] = useState<"yaml" | "markdown">("yaml");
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

  const content =
    activeTab === "yaml"
      ? generateGithubActionsYaml(result)
      : generatePrMarkdown(result);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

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
        <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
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
                <span>PR Comment Markdown</span>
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
                  <span>
                    {activeTab === "yaml"
                      ? "Copy GitHub Actions YAML"
                      : "Copy PR Markdown"}
                  </span>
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

        <div className="p-4 overflow-auto bg-[#0B0D10]">
          <pre className="text-xs font-mono text-[#E6EAF0] leading-relaxed whitespace-pre">
            {content}
          </pre>
        </div>
      </div>
    </div>
  );
}
