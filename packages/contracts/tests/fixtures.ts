import type {
  IntentAnalysisInput,
  IntentAnalysisOutput,
  IntentBenchRecord,
  BenchmarkPrediction,
  BenchmarkReport,
} from "@repo/contracts";

export const input = {
  language: "typescript",
  domain: "payment",
  requirements: [
    { id: "REQ-001", description: "Retries must reuse the same payment key" },
  ],
  codeBefore: "const key = uuid(); retry(() => pay(key));",
  codeAfter: "retry(() => pay(uuid()));",
  context: {
    beforePath: "old.ts",
    afterPath: "payment.ts",
    assumptions: ["retry may execute its callback more than once"],
  },
} satisfies IntentAnalysisInput;

export const inventory = {
  language: "typescript",
  domain: "inventory",
  requirements: [{ id: "stock", description: "Stock must never be negative" }],
  codeBefore: "",
  codeAfter: "if (stock > 0) stock--;",
} satisfies IntentAnalysisInput;

export const evidence = {
  source: "CODE_AFTER",
  quote: "pay(uuid())",
  startLine: 1,
  endLine: 1,
  explanation: "Each callback generates a new payment key.",
} as const;
export const violated = {
  verdict: "VIOLATED",
  summary: "Retries generate a new payment key.",
  findings: [
    {
      requirementId: "REQ-001",
      category: "IDEMPOTENCY",
      severity: "HIGH",
      evidence: [evidence],
      businessImpact: "A retried payment could charge twice.",
      suggestedFix: "Generate the key once before retrying.",
    },
  ],
  missingContext: [],
} satisfies IntentAnalysisOutput;
export const preserved = {
  verdict: "PRESERVED",
  summary: "The retry callback captures the same key.",
  findings: [],
  missingContext: [],
} satisfies IntentAnalysisOutput;
export const uncertain = {
  verdict: "INSUFFICIENT_CONTEXT",
  summary: "Callback execution semantics are unknown.",
  findings: [],
  missingContext: ["Can retry call its callback multiple times?"],
} satisfies IntentAnalysisOutput;

export const record = {
  schemaVersion: "1.0.0",
  id: "payment-broken",
  familyId: "payments",
  repositoryId: "checkout",
  category: "IDEMPOTENCY",
  difficulty: "EASY",
  split: "TEST",
  pairId: "pay-1",
  variant: "INVALID",
  input,
  expectedOutput: violated,
  verification: {
    method: "EXECUTABLE_TEST",
    status: "VERIFIED",
    testCaseIds: ["retry-twice"],
    rationale: "Both attempts must receive the same key.",
  },
  provenance: { source: "MANUAL" },
} satisfies IntentBenchRecord;
export const valid = {
  ...record,
  id: "payment-safe",
  variant: "VALID",
  input: { ...input, codeAfter: input.codeBefore },
  expectedOutput: preserved,
} satisfies IntentBenchRecord;
export const removed = {
  ...record,
  id: "payment-unknown",
  variant: "CONTEXT_REMOVED",
  input: { ...input, context: undefined },
  expectedOutput: uncertain,
} satisfies IntentBenchRecord;
export const prediction = {
  modelId: "local",
  recordId: record.id,
  latencyMs: 12,
  status: "VALID",
  output: violated,
} satisfies BenchmarkPrediction;
export const timeout = {
  modelId: "local",
  recordId: record.id,
  latencyMs: 50,
  status: "PROVIDER_ERROR",
  errorCode: "TIMEOUT",
  message: "Request timed out",
} satisfies BenchmarkPrediction;
export const invalid = {
  modelId: "local",
  recordId: record.id,
  latencyMs: 13,
  status: "INVALID_OUTPUT",
  issues: [
    {
      code: "QUOTE_MISMATCH",
      path: ["output", "findings", 0, "evidence", 0, "quote"],
      message: "Excerpt absent",
    },
  ],
} satisfies BenchmarkPrediction;
export const rate = { value: 1 / 3, numerator: 1, denominator: 3 };
export const report = {
  schemaVersion: "1.0.0",
  runId: "run",
  modelId: "local",
  modelRevision: "rev",
  datasetVersion: "v1",
  split: "TEST",
  timestamp: "2026-01-01T10:00:00+05:30",
  totalRecords: 3,
  successfulPredictions: 1,
  invalidOutputs: 1,
  providerErrors: 1,
  metrics: {
    macroF1: null,
    accuracy: rate,
    violationRecall: null,
    falsePositiveRate: null,
    counterfactualPairAccuracy: null,
    abstentionAccuracy: null,
    evidenceAccuracy: null,
    jsonValidityRate: rate,
    meanLatencyMs: 25,
  },
} satisfies BenchmarkReport;
