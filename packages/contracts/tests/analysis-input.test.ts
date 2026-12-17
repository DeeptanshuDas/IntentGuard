import { expect, test } from "bun:test";
import {
  validateAnalysisInput,
  MAX_CODE_CHARS,
  MAX_TOTAL_CHARS,
  MAX_RELATED_CODE,
  MAX_REQUIREMENTS,
} from "@repo/contracts";
import { input, inventory } from "./fixtures.js";

test("minimal inventory, deletion and no-op preserve whitespace", () => {
  for (const codeAfter of [inventory.codeAfter, "", " \tlet x;\r\n"]) {
    const example = {
      ...inventory,
      codeBefore: codeAfter === inventory.codeAfter ? "" : " \tlet x;\r\n",
      codeAfter,
    };
    expect(validateAnalysisInput(example)).toEqual({
      success: true,
      data: example,
    });
  }
});
const snippet = { id: "retry", path: "retry.ts", code: "\treturn f();\r\n" };
test("accepts explicit provenance and bounded related context", () => {
  const example = {
    ...input,
    requirements: input.requirements.map((r) => ({
      ...r,
      source: { id: "ticket", path: "ticket.md", startLine: 3, endLine: 3 },
    })),
    context: {
      dependencies: [
        { name: "retry", description: "Retry helper", version: "1" },
      ],
      relatedCode: [snippet],
    },
  };
  expect(validateAnalysisInput(example)).toEqual({
    success: true,
    data: example,
  });
});
for (const [name, fields] of Object.entries({
  "empty requirements": { requirements: [] },
  "duplicate requirements": {
    requirements: [...input.requirements, ...input.requirements],
  },
  "empty sources": { codeBefore: "", codeAfter: "" },
  "blank sources": { codeBefore: "\n", codeAfter: " " },
  "blank ID": { requirements: [{ id: " ", description: "x" }] },
  "blank domain": { domain: "\t" },
  "unsupported language": { language: "js" },
  "leaked answer": { expectedVerdict: "VIOLATED" },
  "unknown nested fields": { context: { mutationOperator: "drop-check" } },
  "duplicate related IDs": { context: { relatedCode: [snippet, snippet] } },
  "partial requirement range": {
    requirements: [{ ...input.requirements[0], source: { startLine: 1 } }],
  },
  "excess requirements": {
    requirements: Array.from({ length: MAX_REQUIREMENTS + 1 }, (_, id) => ({
      id: String(id),
      description: "x",
    })),
  },
  "excess related code": {
    context: {
      relatedCode: Array.from({ length: MAX_RELATED_CODE + 1 }, (_, id) => ({
        ...snippet,
        id: String(id),
      })),
    },
  },
  "oversized code": { codeBefore: "a".repeat(MAX_CODE_CHARS + 1) },
  "oversized diff": { diff: "a".repeat(MAX_CODE_CHARS + 1) },
  "oversized related code": {
    context: {
      relatedCode: [{ ...snippet, code: "a".repeat(MAX_CODE_CHARS + 1) }],
    },
  },
  "oversized aggregate": {
    context: { assumptions: ["x".repeat(MAX_TOTAL_CHARS)] },
  },
}))
  test("rejects " + name, () =>
    expect(validateAnalysisInput({ ...input, ...fields }).success).toBe(false),
  );

test("inclusive aggregate budget counts all input text", () => {
  const base = { ...inventory, codeAfter: "x".repeat(MAX_CODE_CHARS) };
  const count =
    base.language.length +
    base.domain.length +
    "stock".length +
    "Stock must never be negative".length +
    MAX_CODE_CHARS;
  const fill = "x".repeat(MAX_TOTAL_CHARS - count);
  expect(
    validateAnalysisInput({ ...base, context: { assumptions: [fill] } })
      .success,
  ).toBe(true);
  expect(
    validateAnalysisInput({ ...base, context: { assumptions: [fill + "x"] } })
      .success,
  ).toBe(false);
});
