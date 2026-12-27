import { NextRequest, NextResponse } from "next/server";
import { formatCiTextReport } from "@/lib/exports";
import { diffResponseHeaders } from "@/lib/headerDiff";
import {
  computeDeltas,
  computeLatencyStats,
  evaluateVerdict,
  summarizeChanges,
} from "@/lib/metrics";
import { diffSchemas } from "@/lib/schemaDiff";
import type {
  BurstSample,
  DiffRequest,
  DiffResponse,
  EndpointResult,
  HttpMethod,
} from "@/lib/types";

const ALLOWED_METHODS: HttpMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE"];
const REQUEST_TIMEOUT_MS = 5000;

function resolveAndValidateUrl(
  rawUrl: string,
  origin: string,
): { ok: true; resolved: string } | { ok: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, error: "URL is required." };
  }

  if (trimmed.startsWith("/api/mock/")) {
    return { ok: true, resolved: new URL(trimmed, origin).toString() };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return {
        ok: false,
        error: `Unsupported protocol "${parsed.protocol}". Only http:// and https:// are allowed.`,
      };
    }
    return { ok: true, resolved: parsed.toString() };
  } catch {
    return {
      ok: false,
      error: `Invalid URL "${trimmed}". Provide a valid http(s):// URL or /api/mock/* path.`,
    };
  }
}

async function executeSingleRequest(
  url: string,
  method: HttpMethod,
  headers: Record<string, string>,
  body: string | undefined,
  index: number,
): Promise<{
  sample: BurstSample;
  parsedJson: unknown | null;
  rawPreview: string | null;
  responseHeaders: Record<string, string> | null;
  parseError?: string;
}> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const start = performance.now();

  try {
    const init: RequestInit = {
      method,
      headers,
      signal: controller.signal,
      cache: "no-store",
    };

    if (body && method !== "GET" && method !== "DELETE") {
      init.body = body;
    }

    const res = await fetch(url, init);
    const responseHeaders: Record<string, string> = {};
    res.headers.forEach((value, key) => {
      responseHeaders[key.toLowerCase()] = value;
    });

    const text = await res.text();
    const latencyMs = Math.round((performance.now() - start) * 100) / 100;
    const bytes = new TextEncoder().encode(text).length;

    let parsedJson: unknown | null = null;
    let parseError: string | undefined;

    if (text.length > 0) {
      try {
        parsedJson = JSON.parse(text);
      } catch {
        parseError = `Response was not valid JSON (HTTP ${res.status}, content-type: ${res.headers.get("content-type") ?? "unknown"}).`;
      }
    }

    return {
      sample: {
        index,
        status: res.status,
        latencyMs,
        bytes,
        ok: res.ok,
      },
      parsedJson,
      rawPreview: text.slice(0, 12000),
      responseHeaders,
      parseError,
    };
  } catch (err) {
    const latencyMs = Math.round((performance.now() - start) * 100) / 100;
    const isAbort = err instanceof Error && err.name === "AbortError";
    const message = isAbort
      ? `Request timed out after ${REQUEST_TIMEOUT_MS}ms.`
      : err instanceof Error
        ? err.message
        : "Network request failed.";

    return {
      sample: {
        index,
        status: null,
        latencyMs,
        bytes: 0,
        ok: false,
        error: message,
      },
      parsedJson: null,
      rawPreview: null,
      responseHeaders: null,
      parseError: message,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function runBurst(
  rawUrl: string,
  resolvedUrl: string,
  method: HttpMethod,
  burstCount: number,
  headers: Record<string, string>,
  body: string | undefined,
): Promise<{ result: EndpointResult; responseHeaders: Record<string, string> }> {
  const tasks = Array.from({ length: burstCount }, (_, i) =>
    executeSingleRequest(resolvedUrl, method, headers, body, i + 1),
  );
  const results = await Promise.all(tasks);

  const samples = results.map((r) => r.sample);
  const stats = computeLatencyStats(samples);
  const statusCodes = Array.from(
    new Set(
      samples
        .map((s) => s.status)
        .filter((code): code is number => code !== null),
    ),
  );

  const firstWithJson = results.find((r) => r.parsedJson !== null);
  const firstWithPreview = results.find((r) => r.rawPreview !== null);
  const firstWithHeaders = results.find((r) => r.responseHeaders !== null);
  const firstError =
    results.find((r) => r.sample.error)?.sample.error ??
    results.find((r) => r.parseError)?.parseError;

  return {
    result: {
      url: rawUrl,
      resolvedUrl,
      stats,
      samples,
      sampleBody: firstWithJson?.parsedJson ?? null,
      rawBodyPreview: firstWithPreview?.rawPreview ?? null,
      statusCodes,
      error: firstWithJson ? undefined : firstError,
    },
    responseHeaders: firstWithHeaders?.responseHeaders ?? {},
  };
}

export async function POST(req: NextRequest) {
  let payload: Partial<DiffRequest>;
  try {
    payload = (await req.json()) as Partial<DiffRequest>;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const baseUrl = typeof payload.baseUrl === "string" ? payload.baseUrl : "";
  const candidateUrl =
    typeof payload.candidateUrl === "string" ? payload.candidateUrl : "";

  const methodCandidate =
    typeof payload.method === "string"
      ? (payload.method.toUpperCase() as HttpMethod)
      : "GET";
  const method: HttpMethod = ALLOWED_METHODS.includes(methodCandidate)
    ? methodCandidate
    : "GET";

  const rawBurst =
    typeof payload.burstCount === "number" && Number.isFinite(payload.burstCount)
      ? Math.round(payload.burstCount)
      : 10;
  const burstCount = Math.min(20, Math.max(1, rawBurst));

  const origin = req.nextUrl.origin;
  const baseCheck = resolveAndValidateUrl(baseUrl, origin);
  if (!baseCheck.ok) {
    return NextResponse.json({ error: baseCheck.error }, { status: 400 });
  }

  const candidateCheck = resolveAndValidateUrl(candidateUrl, origin);
  if (!candidateCheck.ok) {
    return NextResponse.json({ error: candidateCheck.error }, { status: 400 });
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (payload.headers && typeof payload.headers === "object") {
    for (const [k, v] of Object.entries(payload.headers)) {
      if (typeof k === "string" && typeof v === "string" && k.trim()) {
        headers[k.trim()] = v;
      }
    }
  }
  const hasAcceptEncoding = Object.keys(headers).some(
    (k) => k.toLowerCase() === "accept-encoding",
  );
  if (!hasAcceptEncoding) {
    headers["Accept-Encoding"] = "gzip, deflate, br";
  }

  const body =
    typeof payload.body === "string" && payload.body.length > 0
      ? payload.body
      : undefined;

  const [baseBurst, candidateBurst] = await Promise.all([
    runBurst(baseUrl, baseCheck.resolved, method, burstCount, headers, body),
    runBurst(
      candidateUrl,
      candidateCheck.resolved,
      method,
      burstCount,
      headers,
      body,
    ),
  ]);

  const baseResult = baseBurst.result;
  const candidateResult = candidateBurst.result;

  const schemaChanges = diffSchemas(
    baseResult.sampleBody,
    candidateResult.sampleBody,
  );
  const summary = summarizeChanges(schemaChanges);
  const deltas = computeDeltas(baseResult.stats, candidateResult.stats);
  const { diffs: headerDiffs, summary: headerSummary } = diffResponseHeaders(
    baseBurst.responseHeaders,
    candidateBurst.responseHeaders,
  );
  const { verdict, verdictReasons } = evaluateVerdict(
    baseResult,
    candidateResult,
    summary,
    deltas,
    headerSummary,
  );

  const normalizedRequest: DiffRequest = {
    baseUrl,
    candidateUrl,
    method,
    burstCount,
    headers: payload.headers,
    body,
  };

  const response: DiffResponse = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    request: normalizedRequest,
    verdict,
    verdictReasons,
    base: baseResult,
    candidate: candidateResult,
    schemaChanges,
    summary,
    deltas,
    headerDiffs,
    headerSummary,
  };

  const format = req.nextUrl.searchParams.get("format");
  const failOnWarn = req.nextUrl.searchParams.get("failOnWarn") === "1";

  if (format === "ci") {
    const isBlocked =
      response.verdict === "FAIL" ||
      (failOnWarn && response.verdict === "WARN");
    const p95DeltaHeader = `${response.deltas.p95Pct > 0 ? "+" : ""}${response.deltas.p95Pct}%`;
    const report = formatCiTextReport(response, failOnWarn);

    return new NextResponse(report, {
      status: isBlocked ? 422 : 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-PulseDiff-Verdict": response.verdict,
        "X-PulseDiff-Breaking-Count": String(response.summary.breakingCount),
        "X-PulseDiff-P95-Delta": p95DeltaHeader,
      },
    });
  }

  return NextResponse.json(response, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}
