import { expect, test } from "bun:test";
import {
  BenchmarkPredictionSchema,
  BenchmarkReportSchema,
  MAX_RAW_RESPONSE_CHARS,
  RateSchema,
  validatePredictionAgainstRecord,
} from "@repo/contracts";
import {
  record,
  removed,
  uncertain,
  prediction,
  invalid,
  timeout,
  report,
  rate,
  violated,
  evidence,
} from "./fixtures.js";

test("abstention is a valid prediction, failures carry no answer", () => {
  const abstention = { ...prediction, recordId: removed.id, output: uncertain };
  expect(validatePredictionAgainstRecord(removed, abstention)).toEqual({
    success: true,
    data: abstention,
  });
  for (const p of [timeout, invalid]) {
    expect(validatePredictionAgainstRecord(record, p)).toEqual({
      success: true,
      data: p,
    });
    expect(
      BenchmarkPredictionSchema.safeParse({ ...p, output: uncertain }).success,
    ).toBe(false);
  }
});
test("prediction must target this record and cite the right revision", () => {
  const p = {
    ...prediction,
    output: {
      ...violated,
      findings: [
        {
          ...violated.findings[0],
          evidence: [{ ...evidence, source: "CODE_BEFORE" }],
        },
      ],
    },
  };
  expect(BenchmarkPredictionSchema.safeParse(p).success).toBe(true);
  expect(validatePredictionAgainstRecord(record, p)).toMatchObject({
    success: false,
    issues: [{ code: "QUOTE_MISMATCH" }],
  });
  expect(
    validatePredictionAgainstRecord(record, {
      ...prediction,
      recordId: "other",
    }),
  ).toMatchObject({ success: false, issues: [{ code: "RECORD_MISMATCH" }] });
});
for (const [name, value] of Object.entries({
  "malformed success": { ...prediction, output: { verdict: "VIOLATED" } },
  "success alias": { ...prediction, status: "SUCCESS" },
  "negative latency": { ...prediction, latencyMs: -1 },
  "infinite latency": { ...prediction, latencyMs: Infinity },
  "missing details": { ...invalid, issues: [] },
  "raw response too long": {
    ...invalid,
    rawResponse: "x".repeat(MAX_RAW_RESPONSE_CHARS + 1),
  },
  "blank error code": { ...timeout, errorCode: " " },
  "blank error message": { ...timeout, message: "" },
}))
  test("rejects " + name, () =>
    expect(BenchmarkPredictionSchema.safeParse(value).success).toBe(false),
  );

test("zero score and undefined denominator differ", () => {
  const empty = { value: null, numerator: 0, denominator: 0 };
  expect(RateSchema.parse(empty)).toEqual(empty);
  expect(RateSchema.parse({ ...empty, value: 0, denominator: 1 }).value).toBe(
    0,
  );
  for (const r of [
    { ...empty, value: 0 },
    { ...empty, numerator: 1 },
    { ...rate, numerator: 4 },
    { ...rate, value: null },
    { ...rate, value: 0.9 },
  ])
    expect(RateSchema.safeParse(r).success).toBe(false);
  expect(BenchmarkReportSchema.parse(report)).toEqual(report);
  expect(
    BenchmarkReportSchema.safeParse({
      ...report,
      totalRecords: 0,
      successfulPredictions: 0,
      invalidOutputs: 0,
      providerErrors: 0,
      metrics: {
        ...report.metrics,
        accuracy: empty,
        jsonValidityRate: empty,
        meanLatencyMs: null,
      },
    }).success,
  ).toBe(true);
});
for (const [name, changes] of Object.entries({
  "missing zone": { timestamp: "2026-01-01T10:00:00" },
  "bad date": { timestamp: "2026-02-30T10:00:00Z" },
  "unknown version": { schemaVersion: "1.0.1" },
  "bad total": { totalRecords: 4 },
  "fractional counts": { providerErrors: 0.5 },
  "negative counts": { invalidOutputs: -1 },
  "out-of-range score": { metrics: { ...report.metrics, macroF1: 1.01 } },
  NaN: { metrics: { ...report.metrics, meanLatencyMs: NaN } },
  "excluded failures": {
    metrics: {
      ...report.metrics,
      accuracy: { value: 1, numerator: 1, denominator: 1 },
    },
  },
  "credited failures": {
    metrics: {
      ...report.metrics,
      accuracy: { value: 1, numerator: 3, denominator: 3 },
    },
  },
  "rows as pairs": {
    metrics: { ...report.metrics, counterfactualPairAccuracy: rate },
  },
  "JSON counted for timeout": {
    metrics: {
      ...report.metrics,
      jsonValidityRate: { ...rate, value: 1, numerator: 3 },
    },
  },
}))
  test("report rejects " + name, () =>
    expect(
      BenchmarkReportSchema.safeParse({ ...report, ...changes }).success,
    ).toBe(false),
  );
