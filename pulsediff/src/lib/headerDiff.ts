import type {
  HeaderCategory,
  HeaderDiffItem,
  HeaderDiffSeverity,
  HeaderDiffSummary,
} from "./types";

const IGNORED_HEADERS = new Set([
  "date",
  "etag",
  "age",
  "x-request-id",
  "cf-ray",
  "x-vercel-id",
  "content-length",
]);

const SEVERITY_ORDER: Record<HeaderDiffSeverity, number> = {
  breaking: 0,
  warning: 1,
  safe: 2,
  unchanged: 3,
};

function normalizeHeaders(
  headers: Record<string, string>,
): Record<string, string> {
  const normalized: Record<string, string> = {};
  for (const [key, val] of Object.entries(headers)) {
    const lower = key.toLowerCase().trim();
    if (!IGNORED_HEADERS.has(lower)) {
      normalized[lower] = val.trim();
    }
  }
  return normalized;
}

function getCategory(header: string): HeaderCategory {
  if (header === "content-type") return "content";
  if (header === "content-encoding") return "compression";
  if (header === "cache-control" || header === "vary") return "caching";
  if (
    header === "access-control-allow-origin" ||
    header === "x-content-type-options" ||
    header === "strict-transport-security" ||
    header === "x-powered-by" ||
    header === "server"
  ) {
    return "security";
  }
  return "other";
}

function extractMediaType(contentType: string | null): string | null {
  if (!contentType) return null;
  return contentType.split(";")[0]?.trim().toLowerCase() ?? null;
}

function isJsonMediaType(mediaType: string | null): boolean {
  if (!mediaType) return false;
  return mediaType === "application/json" || mediaType.endsWith("+json");
}

function parseMaxAge(cacheControl: string | null): number | null {
  if (!cacheControl) return null;
  const match = cacheControl.match(/max-age\s*=\s*(\d+)/i);
  return match ? Number.parseInt(match[1], 10) : null;
}

function isNoCacheDirective(cacheControl: string | null): boolean {
  if (!cacheControl) return false;
  const lower = cacheControl.toLowerCase();
  return lower.includes("no-store") || lower.includes("no-cache");
}

function hasCompression(encoding: string | null): boolean {
  if (!encoding) return false;
  const lower = encoding.toLowerCase();
  return (
    lower.includes("gzip") ||
    lower.includes("br") ||
    lower.includes("deflate") ||
    lower.includes("zstd")
  );
}

function parseVaryTokens(vary: string | null): Set<string> {
  if (!vary) return new Set();
  return new Set(
    vary
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean),
  );
}

function classifyHeader(
  header: string,
  baseVal: string | null,
  candVal: string | null,
): { severity: HeaderDiffSeverity; reason: string } {
  if (header === "content-type") {
    const baseMedia = extractMediaType(baseVal);
    const candMedia = extractMediaType(candVal);
    if (isJsonMediaType(baseMedia) && !isJsonMediaType(candMedia)) {
      return {
        severity: "breaking",
        reason: `Content-Type changed from ${baseMedia} to ${candMedia ?? "(missing)"}; JSON clients will fail to parse.`,
      };
    }
    if (baseMedia === candMedia) {
      return {
        severity: "unchanged",
        reason: "Media type matches baseline.",
      };
    }
    return {
      severity: "safe",
      reason: `Content-Type updated from ${baseMedia ?? "(missing)"} to ${candMedia ?? "(missing)"}.`,
    };
  }

  if (header === "content-encoding") {
    const baseComp = hasCompression(baseVal);
    const candComp = hasCompression(candVal);
    if (baseComp && !candComp) {
      return {
        severity: "warning",
        reason: `Compression dropped (${baseVal} removed); bandwidth usage and transfer time will increase.`,
      };
    }
    if (!baseComp && candComp) {
      return {
        severity: "safe",
        reason: `Compression enabled (${candVal}); reduces transfer payload size.`,
      };
    }
    if (baseVal === candVal) {
      return { severity: "unchanged", reason: "Compression matches baseline." };
    }
    return {
      severity: "safe",
      reason: `Content-Encoding changed from ${baseVal ?? "(none)"} to ${candVal ?? "(none)"}.`,
    };
  }

  if (header === "cache-control") {
    if (baseVal === candVal) {
      return { severity: "unchanged", reason: "Cache-Control matches baseline." };
    }
    const baseMaxAge = parseMaxAge(baseVal);
    const candMaxAge = parseMaxAge(candVal);
    const baseNoCache = isNoCacheDirective(baseVal);
    const candNoCache = isNoCacheDirective(candVal);

    if (
      (baseMaxAge !== null && baseMaxAge > 0 && (candNoCache || candVal === null)) ||
      (baseVal !== null && !baseNoCache && candNoCache)
    ) {
      return {
        severity: "warning",
        reason: `Caching disabled or removed (${baseVal} -> ${candVal ?? "(missing)"}); origin load will increase.`,
      };
    }
    if (
      baseMaxAge !== null &&
      baseMaxAge > 0 &&
      candMaxAge !== null &&
      candMaxAge < baseMaxAge * 0.5
    ) {
      return {
        severity: "warning",
        reason: `Cache max-age cut by >50% (${baseMaxAge}s -> ${candMaxAge}s).`,
      };
    }
    if (
      (baseVal === null || baseNoCache) &&
      candMaxAge !== null &&
      candMaxAge > 0
    ) {
      return {
        severity: "safe",
        reason: `Caching introduced (${candVal}).`,
      };
    }
    if (
      baseMaxAge !== null &&
      candMaxAge !== null &&
      candMaxAge > baseMaxAge
    ) {
      return {
        severity: "safe",
        reason: `Cache max-age strengthened (${baseMaxAge}s -> ${candMaxAge}s).`,
      };
    }
    if (candVal?.toLowerCase().includes("immutable") && !baseVal?.toLowerCase().includes("immutable")) {
      return {
        severity: "safe",
        reason: "Added immutable directive to Cache-Control.",
      };
    }
    return {
      severity: "unchanged",
      reason: "Cache-Control directives updated without regression.",
    };
  }

  if (header === "access-control-allow-origin") {
    if (baseVal === candVal) {
      return { severity: "unchanged", reason: "CORS origin matches baseline." };
    }
    if (baseVal !== null && candVal === null) {
      return {
        severity: "breaking",
        reason: `CORS header removed (was ${baseVal}); browser clients will fail preflight/reads.`,
      };
    }
    if (baseVal !== null && baseVal !== "*" && candVal === "*") {
      return {
        severity: "warning",
        reason:
          "CORS widened to wildcard (*); exposes endpoint to any cross-origin site.",
      };
    }
    if (baseVal === "*" && candVal !== null && candVal !== "*") {
      return {
        severity: "safe",
        reason: `CORS tightened from * to ${candVal}.`,
      };
    }
    return {
      severity: "safe",
      reason: `CORS origin updated (${baseVal ?? "(missing)"} -> ${candVal ?? "(missing)"}).`,
    };
  }

  if (
    header === "x-content-type-options" ||
    header === "strict-transport-security"
  ) {
    if (baseVal === candVal) {
      return { severity: "unchanged", reason: "Security header matches baseline." };
    }
    if (baseVal !== null && candVal === null) {
      return {
        severity: "warning",
        reason: `Security header ${header} dropped on Candidate.`,
      };
    }
    if (baseVal === null && candVal !== null) {
      return {
        severity: "safe",
        reason: `Security header ${header} added on Candidate.`,
      };
    }
    return {
      severity: "unchanged",
      reason: `Security header ${header} updated.`,
    };
  }

  if (header === "x-powered-by" || header === "server") {
    if (baseVal === candVal) {
      return {
        severity: "unchanged",
        reason: "Server fingerprint header unchanged.",
      };
    }
    if (baseVal === null && candVal !== null) {
      return {
        severity: "warning",
        reason: "Framework version leaked in response headers.",
      };
    }
    if (baseVal !== null && candVal === null) {
      return {
        severity: "safe",
        reason: `Server fingerprint header ${header} removed on Candidate.`,
      };
    }
    return {
      severity: "warning",
      reason: `Server fingerprint changed (${baseVal} -> ${candVal}).`,
    };
  }

  if (header === "vary") {
    const baseTokens = parseVaryTokens(baseVal);
    const candTokens = parseVaryTokens(candVal);
    const droppedImportant = ["accept-encoding", "origin"].filter(
      (tok) => baseTokens.has(tok) && !candTokens.has(tok),
    );
    if (droppedImportant.length > 0) {
      return {
        severity: "warning",
        reason: `Vary dropped ${droppedImportant.join(", ")}; shared caches may serve mismatched responses.`,
      };
    }
    if (baseVal === candVal) {
      return { severity: "unchanged", reason: "Vary header matches baseline." };
    }
    return {
      severity: "safe",
      reason: `Vary updated (${baseVal ?? "(missing)"} -> ${candVal ?? "(missing)"}).`,
    };
  }

  if (baseVal === candVal) {
    return { severity: "unchanged", reason: "Matches baseline." };
  }
  return {
    severity: "safe",
    reason: `Header updated (${baseVal ?? "(missing)"} -> ${candVal ?? "(missing)"}).`,
  };
}

export function diffResponseHeaders(
  baseHeaders: Record<string, string>,
  candidateHeaders: Record<string, string>,
): { diffs: HeaderDiffItem[]; summary: HeaderDiffSummary } {
  const normBase = normalizeHeaders(baseHeaders);
  const normCand = normalizeHeaders(candidateHeaders);
  const allHeaders = Array.from(
    new Set([...Object.keys(normBase), ...Object.keys(normCand)]),
  ).sort();

  const diffs: HeaderDiffItem[] = [];
  const summary: HeaderDiffSummary = {
    breaking: 0,
    warning: 0,
    safe: 0,
    unchanged: 0,
  };

  for (const header of allHeaders) {
    const baseValue = normBase[header] ?? null;
    const candidateValue = normCand[header] ?? null;
    const { severity, reason } = classifyHeader(
      header,
      baseValue,
      candidateValue,
    );

    summary[severity]++;
    diffs.push({
      header,
      category: getCategory(header),
      baseValue,
      candidateValue,
      severity,
      reason,
    });
  }

  diffs.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  return { diffs, summary };
}
