import { expect, test } from "bun:test";
import {
  IntentBenchRecordSchema,
  toModelInput,
  validatePredictionAgainstRecord,
  toEvidenceRow,
  type BenchmarkPrediction,
  type IntentAnalysisOutput,
  type IntentAnalysisInput,
  type Finding,
} from "@repo/contracts";
import {
  record,
  prediction,
  input,
  evidence,
  timeout,
  invalid,
} from "./fixtures.js";

function describePrediction(p: BenchmarkPrediction): string {
  switch (p.status) {
    case "PROVIDER_ERROR":
      return p.errorCode;
    case "INVALID_OUTPUT":
      return p.issues.map((i) => i.code).join();
    case "VALID": {
      const output: IntentAnalysisOutput = p.output;
      switch (output.verdict) {
        case "VIOLATED": {
          const first: Finding = output.findings[0];
          return first.requirementId;
        }
        case "PRESERVED": {
          const none: [] = output.findings;
          return String(none.length);
        }
        case "INSUFFICIENT_CONTEXT":
          return output.missingContext[0];
      }
    }
  }
}
test("consumer narrows both public discriminated unions", () => {
  expect([prediction, timeout, invalid].map(describePrediction)).toEqual([
    "REQ-001",
    "TIMEOUT",
    "QUOTE_MISMATCH",
  ]);
});
test("verified payment regression flows from the workspace import to an exact evidence row", () => {
  const example = IntentBenchRecordSchema.parse(record);
  const request: IntentAnalysisInput = toModelInput(example);
  expect(request).toEqual(input);
  const result = validatePredictionAgainstRecord(example, prediction);
  if (
    !result.success ||
    result.data.status !== "VALID" ||
    result.data.output.verdict !== "VIOLATED"
  )
    throw new Error("Expected a grounded violation");
  const citation = result.data.output.findings[0].evidence[0];
  expect(
    toEvidenceRow(request, citation, { baseSha: "old", headSha: "new" }),
  ).toEqual({
    success: true,
    data: {
      filePath: "payment.ts",
      commitSha: "new",
      startLine: 1,
      endLine: 1,
      snippet: "pay(uuid())",
      explanation: "Each callback generates a new payment key.",
    },
  });
  expect(toEvidenceRow(request, citation)).toMatchObject({
    success: false,
    issues: [{ code: "UNMAPPABLE_EVIDENCE" }],
  });
  expect(citation).toEqual(evidence);
});
