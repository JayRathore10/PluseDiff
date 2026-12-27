export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type Verdict = "PASS" | "WARN" | "FAIL";

export type ChangeSeverity = "breaking" | "warning" | "safe";

export type HeaderCategory =
  | "compression"
  | "caching"
  | "security"
  | "content"
  | "other";

export type HeaderDiffSeverity =
  | "breaking"
  | "warning"
  | "safe"
  | "unchanged";

export interface HeaderDiffItem {
  header: string;
  category: HeaderCategory;
  baseValue: string | null;
  candidateValue: string | null;
  severity: HeaderDiffSeverity;
  reason: string;
}

export interface HeaderDiffSummary {
  breaking: number;
  warning: number;
  safe: number;
  unchanged: number;
}

export interface DiffRequest {
  baseUrl: string;
  candidateUrl: string;
  method: HttpMethod;
  burstCount: number;
  headers?: Record<string, string>;
  body?: string;
}

export interface SchemaChange {
  severity: ChangeSeverity;
  path: string;
  baseType: string;
  candidateType: string;
  reason: string;
}

export interface BurstSample {
  index: number;
  status: number | null;
  latencyMs: number;
  bytes: number;
  ok: boolean;
  error?: string;
}

export interface LatencyStats {
  min: number;
  p50: number;
  p95: number;
  max: number;
  avg: number;
  successRate: number;
  payloadBytes: number;
}

export interface EndpointResult {
  url: string;
  resolvedUrl: string;
  stats: LatencyStats;
  samples: BurstSample[];
  sampleBody: unknown | null;
  rawBodyPreview: string | null;
  statusCodes: number[];
  error?: string;
}

export interface LatencyDeltas {
  p50Ms: number;
  p50Pct: number;
  p95Ms: number;
  p95Pct: number;
  payloadBytes: number;
  payloadPct: number;
}

export interface DiffSummary {
  breakingCount: number;
  warningCount: number;
  safeCount: number;
  totalChanges: number;
}

export interface DiffResponse {
  id: string;
  timestamp: string;
  request: DiffRequest;
  verdict: Verdict;
  verdictReasons: string[];
  base: EndpointResult;
  candidate: EndpointResult;
  schemaChanges: SchemaChange[];
  summary: DiffSummary;
  deltas: LatencyDeltas;
  headerDiffs: HeaderDiffItem[];
  headerSummary: HeaderDiffSummary;
}

export interface SavedRun {
  id: string;
  timestamp: string;
  request: DiffRequest;
  verdict: Verdict;
  verdictReasons: string[];
  summary: DiffSummary;
  deltas: LatencyDeltas;
  baseStats: LatencyStats;
  candidateStats: LatencyStats;
  response: DiffResponse;
}
