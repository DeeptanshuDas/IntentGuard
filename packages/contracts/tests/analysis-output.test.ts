import { expect, test } from "bun:test";
import {
  IntentAnalysisOutputSchema,
  MAX_FINDINGS,
  validateAnalysisAgainstInput,
  validateAnalysisOutput,
} from "@repo/contracts";
import { input, evidence, preserved, uncertain, violated } from "./fixtures.js";

const finding = violated.findings[0];
const withEvidence = (...items: unknown[]) => ({
  ...violated,
  findings: [{ ...finding, evidence: items }],
});
const requirement = {
  source: "REQUIREMENT",
  requirementId: "REQ-001",
  quote: "Retries",
  explanation: "Retry constraint.",
};
const related = {
  source: "RELATED_CODE",
  relatedCodeId: "retry",
  quote: "call();",
  explanation: "Invokes callback.",
};

test("three verdicts and precedence of a confirmed violation", () => {
  for (const value of [
    preserved,
    uncertain,
    violated,
    { ...violated, missingContext: uncertain.missingContext },
  ])
    expect(validateAnalysisOutput(value).success).toBe(true);
});
for (const [name, output] of Object.entries({
  "violation without findings": { ...violated, findings: [] },
  "preserved with findings": { ...preserved, findings: [finding] },
  "preserved with missing context": {
    ...preserved,
    missingContext: ["reason"],
  },
  "uncertain with findings": { ...uncertain, findings: [finding] },
  "uncertain without missing context": { ...uncertain, missingContext: [] },
  "blank missing context": { ...uncertain, missingContext: [" "] },
  "invalid verdict": { ...violated, verdict: "SUCCESS" },
  "unrecognized category": {
    ...violated,
    findings: [{ ...finding, category: "TRANSACTION_ATOMICITY" }],
  },
  confidence: { ...violated, confidence: 99 },
  "too many findings": {
    ...violated,
    findings: Array(MAX_FINDINGS + 1).fill(finding),
  },
  "missing evidence": withEvidence(),
  "requirements alone": withEvidence(requirement),
  "blank quote": withEvidence({ ...evidence, quote: " " }),
  "partial range": withEvidence({ ...evidence, endLine: undefined }),
  "reversed range": withEvidence({ ...evidence, startLine: 2 }),
  "fractional range": withEvidence({ ...evidence, startLine: 0.5 }),
  "zero line": withEvidence({ ...evidence, startLine: 0 }),
  "missing selector": withEvidence({ ...related, relatedCodeId: undefined }),
  "ambiguous selector": withEvidence({ ...related, requirementId: "REQ-001" }),
  "diff file path": withEvidence({ ...evidence, source: "DIFF", path: "file" }),
  "inappropriate selector": withEvidence({ ...evidence, relatedCodeId: "r" }),
}))
  test("rejects " + name, () =>
    expect(validateAnalysisOutput(output).success).toBe(false),
  );

const multiline = {
  ...input,
  codeAfter: "one\r\ntwo\r\nthree",
  diff: "@@\n+pay()",
  context: {
    ...input.context,
    relatedCode: [{ id: "retry", path: "retry.ts", code: "call();" }],
  },
};
test("resolves each source including diff-local lines and CRLF without rewriting", () => {
  const output = withEvidence(
    {
      ...evidence,
      quote: "two\nthree",
      startLine: 2,
      endLine: 3,
      path: "payment.ts",
    },
    { ...evidence, source: "CODE_BEFORE", quote: "pay(key)" },
    requirement,
    related,
    { ...evidence, source: "DIFF", quote: "+pay()", startLine: 2, endLine: 2 },
  );
  const result = validateAnalysisAgainstInput(multiline, output);
  expect(result.success).toBe(true);
  if (result.success)
    expect(result.data).toEqual(IntentAnalysisOutputSchema.parse(output));
  expect(multiline.codeAfter).toBe("one\r\ntwo\r\nthree");
});
for (const [name, source, output, code] of [
  [
    "absent diff",
    input,
    withEvidence({ ...evidence, source: "DIFF" }),
    "SOURCE_UNAVAILABLE",
  ],
  [
    "unknown finding",
    input,
    { ...violated, findings: [{ ...finding, requirementId: "missing" }] },
    "UNKNOWN_REQUIREMENT",
  ],
  [
    "unknown cited requirement",
    input,
    withEvidence(evidence, { ...requirement, requirementId: "missing" }),
    "UNKNOWN_REQUIREMENT",
  ],
  [
    "unknown related code",
    input,
    withEvidence(related),
    "UNKNOWN_RELATED_CODE",
  ],
  [
    "wrong path",
    input,
    withEvidence({ ...evidence, path: "old.ts" }),
    "PATH_MISMATCH",
  ],
  [
    "wrong revision",
    input,
    withEvidence({ ...evidence, source: "CODE_BEFORE" }),
    "QUOTE_MISMATCH",
  ],
  [
    "fabricated quote",
    input,
    withEvidence({ ...evidence, quote: "private material" }),
    "QUOTE_MISMATCH",
  ],
  [
    "outside range",
    multiline,
    withEvidence({ ...evidence, quote: "two" }),
    "QUOTE_MISMATCH",
  ],
  [
    "out of bounds",
    input,
    withEvidence({ ...evidence, startLine: 2, endLine: 2 }),
    "INVALID_RANGE",
  ],
  [
    "partial range",
    input,
    withEvidence({ ...evidence, startLine: undefined }),
    "INVALID_RANGE",
  ],
  [
    "bad selector",
    input,
    withEvidence({ ...evidence, requirementId: "secret" }),
    "INVALID_SELECTOR",
  ],
] as const)
  test("grounding reports " + name, () => {
    const result = validateAnalysisAgainstInput(source, output);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.issues[0]?.code).toBe(code);
      expect(result.issues[0]?.path.slice(0, 2)).toEqual(["findings", 0]);
      expect(JSON.stringify(result)).not.toMatch(
        /private material|pay\(|secret/,
      );
    }
  });
