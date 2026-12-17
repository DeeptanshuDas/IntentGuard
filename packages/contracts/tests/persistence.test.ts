import { expect, test } from "bun:test";
import {
  AnalysisRunSchema,
  FeedbackSchema,
  DatasetRecordSchema,
  VerificationResultDetailsSchema,
  ExtensionsSchema,
  TrainingRunSchema,
  BenchmarkRunSchema,
  BenchmarkResultSchema,
  toDatasetRecord,
  toBenchmarkResult,
  toEvidenceRow,
} from "@repo/contracts";
import {
  input,
  violated,
  preserved,
  record,
  prediction,
  invalid,
  timeout,
  report,
  evidence,
} from "./fixtures.js";

test("analysis snapshots bind outputs, verdicts and execution status", () => {
  const run = {
    inputSnapshot: input,
    status: "SUCCEEDED",
    verdict: "VIOLATED",
    output: violated,
    error: null,
    latencyMs: 10,
  };
  expect(AnalysisRunSchema.safeParse(run).success).toBe(true);
  for (const changes of [
    { verdict: "PRESERVED" },
    { output: null },
    { verdict: null },
    { error: "failed" },
    { inputSnapshot: { ...input, codeAfter: "other()" } },
    { status: "FAILED" },
    { status: "SUCCESS" },
  ])
    expect(AnalysisRunSchema.safeParse({ ...run, ...changes }).success).toBe(
      false,
    );
  for (const status of ["FAILED", "PENDING", "RUNNING", "CANCELLED"]) {
    const incomplete = {
      ...run,
      status,
      output: null,
      verdict: null,
      latencyMs: null,
    };
    expect(AnalysisRunSchema.safeParse(incomplete).success).toBe(true);
    expect(
      AnalysisRunSchema.safeParse({
        ...incomplete,
        verdict: "INSUFFICIENT_CONTEXT",
      }).success,
    ).toBe(false);
  }
});
test("feedback may omit output but cannot contradict it", () => {
  for (const correctedOutput of [null, undefined, preserved])
    expect(
      FeedbackSchema.safeParse({
        correctedVerdict: "PRESERVED",
        correctedOutput,
      }).success,
    ).toBe(true);
  expect(
    FeedbackSchema.safeParse({
      correctedVerdict: "PRESERVED",
      correctedOutput: violated,
    }).success,
  ).toBe(false);
});
const metadata = { datasetVersionId: "version-db", contentHash: "digest" };
test("write projection maps business keys and leaves relational identity separate", () => {
  const row = toDatasetRecord(record, metadata);
  expect(row).toEqual({
    ...metadata,
    recordKey: record.id,
    familyId: record.familyId,
    pairId: record.pairId,
    sourceRepository: record.repositoryId,
    category: "IDEMPOTENCY",
    split: "TEST",
    status: "VERIFIED",
    input,
    expectedOutput: violated,
    expectedVerdict: "VIOLATED",
  });
  expect(row).not.toHaveProperty("id");
  const stored = DatasetRecordSchema.parse({
    ...row,
    id: "db-row",
    feedbackId: null,
    sourceRepository: null,
    pairId: null,
  });
  expect(stored.id).not.toBe(stored.recordKey);
  expect(
    DatasetRecordSchema.safeParse({ ...row, expectedVerdict: "PRESERVED" })
      .success,
  ).toBe(false);
  expect(
    DatasetRecordSchema.safeParse({
      ...row,
      input: { ...input, codeAfter: "other()" },
    }).success,
  ).toBe(false);
  expect(() =>
    toDatasetRecord({ ...record, split: undefined }, metadata),
  ).toThrow();
  for (const bad of [
    { contentHash: "x" },
    { datasetVersionId: "v" },
    { ...metadata, id: "canonical" },
  ])
    expect(() => toDatasetRecord(record, bad)).toThrow();
});
test("verification details permit null and retain artifact references", () => {
  const details = {
    testCaseIds: ["t"],
    rationale: "Callback repeated",
    artifactRef: "test-log",
  };
  expect(VerificationResultDetailsSchema.parse(details)).toEqual(details);
  expect(VerificationResultDetailsSchema.parse(null)).toBeNull();
  expect(
    VerificationResultDetailsSchema.safeParse({ ...details, testCaseIds: [1] })
      .success,
  ).toBe(false);
});
const versioned = {
  schemaVersion: "1.0.0",
  extensions: { provider: { flags: [1, true, null, "v"] } },
};
test("training and benchmark JSON use versioned settings and finite measurements", () => {
  const configuration = { ...versioned, parameters: { epochs: 3 } };
  const metrics = { ...versioned, observations: { loss: 0.25 } };
  const settings = { ...versioned, evaluatorVersion: "1", split: "TEST" };
  expect(TrainingRunSchema.safeParse({ configuration, metrics }).success).toBe(
    true,
  );
  expect(
    TrainingRunSchema.safeParse({ configuration, metrics: null }).success,
  ).toBe(true);
  expect(
    BenchmarkRunSchema.safeParse({
      configuration: settings,
      metrics: report.metrics,
    }).success,
  ).toBe(true);
  expect(
    BenchmarkRunSchema.safeParse({ configuration: settings, metrics: null })
      .success,
  ).toBe(true);
  expect(
    BenchmarkRunSchema.safeParse({ configuration: settings, metrics: report })
      .success,
  ).toBe(false);
  for (const observations of [
    {},
    { loss: NaN },
    { loss: Infinity },
    { loss: "low" },
  ])
    expect(
      TrainingRunSchema.safeParse({
        configuration,
        metrics: { ...metrics, observations },
      }).success,
    ).toBe(false);
  for (const changes of [
    { schemaVersion: "2" },
    { providerField: 1 },
    { extensions: { value: 1n } },
    { parameters: { apiKey: "fake" } },
  ])
    expect(
      TrainingRunSchema.safeParse({
        configuration: { ...configuration, ...changes },
      }).success,
    ).toBe(false);
});
test("rejects malformed extension data without recursion failures", () => {
  const cycle: Record<string, unknown> = {};
  cycle.self = cycle;
  for (const extensions of [
    null,
    [],
    cycle,
    { nested: [Infinity] },
    { x: NaN },
    { x: undefined },
    { x: 1n },
    { x: () => 0 },
    { x: new Date(0) },
    { x: new Map() },
    { nested: { apiKey: "fake" } },
  ])
    expect(ExtensionsSchema.safeParse(extensions).success).toBe(false);
});
test("benchmark rows preserve validated answers and mark both failures incorrect", () => {
  const success = toBenchmarkResult(record, prediction, "row");
  expect(success).toMatchObject({
    success: true,
    data: {
      recordId: "row",
      prediction: violated,
      predictedVerdict: "VIOLATED",
      correct: true,
    },
  });
  expect(
    toBenchmarkResult(record, { ...prediction, output: preserved }, "row"),
  ).toMatchObject({ success: true, data: { correct: false } });
  expect(
    toBenchmarkResult(record, { ...prediction, latencyMs: 0.5 }, "row").success,
  ).toBe(false);
  if (success.success)
    expect(
      BenchmarkResultSchema.safeParse({
        ...success.data,
        predictedVerdict: "PRESERVED",
      }).success,
    ).toBe(false);
  for (const value of [timeout, { ...invalid, rawResponse: "private" }]) {
    const result = toBenchmarkResult(record, value, "row");
    expect(result).toMatchObject({
      success: true,
      data: {
        status: value.status,
        prediction: null,
        predictedVerdict: null,
        correct: false,
      },
    });
    expect(JSON.stringify(result)).not.toContain("private");
    if (result.success) {
      for (const fields of [
        { correct: true },
        { predictedVerdict: "VIOLATED" },
        { prediction: violated },
      ])
        expect(
          BenchmarkResultSchema.safeParse({ ...result.data, ...fields })
            .success,
        ).toBe(false);
      expect(
        BenchmarkResultSchema.safeParse({
          ...result.data,
          error: null,
          latencyMs: null,
          evidenceCorrect: null,
        }).success,
      ).toBe(true);
    }
  }
});
test("before evidence needs the base revision and a concrete grounded file span", () => {
  const before = { ...evidence, source: "CODE_BEFORE", quote: "pay(key)" };
  const revisions = { baseSha: "base", headSha: "head" };
  expect(toEvidenceRow(input, before, revisions)).toMatchObject({
    success: true,
    data: { commitSha: "base", filePath: "old.ts", snippet: "pay(key)" },
  });
  for (const result of [
    toEvidenceRow(input, before, { headSha: "head" }),
    toEvidenceRow(
      input,
      { ...before, startLine: undefined, endLine: undefined },
      revisions,
    ),
    toEvidenceRow(
      { ...input, context: undefined },
      { ...before, path: "guessed.ts" },
      revisions,
    ),
    toEvidenceRow(input, { ...before, quote: "made up" }, revisions),
    toEvidenceRow(input, { ...before, source: "DIFF" }, revisions),
  ])
    expect(result).toMatchObject({
      success: false,
      issues: [{ code: "UNMAPPABLE_EVIDENCE" }],
    });
});
