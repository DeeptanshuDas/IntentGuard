import { z } from "zod";
import {
  IntentAnalysisInputSchema,
  type IntentAnalysisInput,
} from "./analysis-input.schema.js";
import {
  IntentAnalysisOutputSchema,
  type IntentAnalysisOutput,
  type Evidence,
} from "./analysis-output.schema.js";

export const validateAnalysisInput = (value: unknown) =>
  IntentAnalysisInputSchema.safeParse(value);
export const validateAnalysisOutput = (value: unknown) =>
  IntentAnalysisOutputSchema.safeParse(value);

export const ValidationIssueSchema = z.strictObject({
  code: z.enum([
    "INVALID_INPUT",
    "INVALID_OUTPUT",
    "UNKNOWN_REQUIREMENT",
    "UNKNOWN_RELATED_CODE",
    "SOURCE_UNAVAILABLE",
    "PATH_MISMATCH",
    "QUOTE_MISMATCH",
    "INVALID_RANGE",
    "INVALID_SELECTOR",
    "INVALID_RECORD",
    "DUPLICATE_ID",
    "FAMILY_OVERLAP",
    "REPOSITORY_OVERLAP",
    "PAIR_OVERLAP",
    "UNASSIGNED_SPLIT",
    "INVALID_PAIR",
    "UNVERIFIED_RECORD",
    "INVALID_PREDICTION",
    "RECORD_MISMATCH",
    "UNMAPPABLE_EVIDENCE",
  ]),
  path: z.array(z.union([z.string(), z.int().nonnegative()])),
  message: z.string().regex(/\S/),
});
export type ValidationIssue = z.infer<typeof ValidationIssueSchema>;
export type ValidationResult<T> =
  { success: true; data: T } | { success: false; issues: ValidationIssue[] };

export function structuralIssues(
  error: z.ZodError,
  code: ValidationIssue["code"],
  prefix: ValidationIssue["path"] = [],
): ValidationIssue[] {
  return error.issues.map((issue) => {
    const path = issue.path.filter((key) => typeof key !== "symbol");
    const field = path.at(-1);
    const evidence = path.includes("evidence");
    const specific =
      evidence && (field === "startLine" || field === "endLine")
        ? "INVALID_RANGE"
        : evidence && field === "source"
          ? "INVALID_SELECTOR"
          : code;
    return {
      code: specific,
      path: [...prefix, ...path],
      message: "Field does not satisfy the contract",
    };
  });
}

function resolveSource(input: IntentAnalysisInput, e: Evidence) {
  switch (e.source) {
    case "CODE_BEFORE":
      return { text: input.codeBefore, path: input.context?.beforePath };
    case "CODE_AFTER":
      return { text: input.codeAfter, path: input.context?.afterPath };
    case "DIFF":
      return { text: input.diff, path: undefined };
    case "RELATED_CODE": {
      const item = input.context?.relatedCode?.find(
        (r) => r.id === e.relatedCodeId,
      );
      return item && { text: item.code, path: item.path };
    }
    case "REQUIREMENT": {
      const item = input.requirements.find((r) => r.id === e.requirementId);
      return item && { text: item.description, path: item.source?.path };
    }
  }
}

const normalize = (text: string) => text.replace(/\r\n?/g, "\n");

export function evidenceIssues(
  input: IntentAnalysisInput,
  e: Evidence,
  path: ValidationIssue["path"],
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const add = (code: ValidationIssue["code"], field: string, message: string) =>
    issues.push({ code, path: [...path, field], message });
  const source = resolveSource(input, e);
  if (!source) {
    if (e.source === "RELATED_CODE")
      add("UNKNOWN_RELATED_CODE", "relatedCodeId", "Unknown related code ID");
    else add("UNKNOWN_REQUIREMENT", "requirementId", "Unknown requirement ID");
    return issues;
  }
  if (
    e.path !== undefined &&
    source.path !== undefined &&
    e.path !== source.path
  )
    add("PATH_MISMATCH", "path", "Evidence path differs from supplied path");
  if (!source.text) {
    add("SOURCE_UNAVAILABLE", "source", "Evidence source is unavailable");
    return issues;
  }
  let text = normalize(source.text);
  if (e.startLine !== undefined && e.endLine !== undefined) {
    const lines = text.split("\n");
    if (e.endLine > lines.length) {
      add("INVALID_RANGE", "endLine", "Evidence range exceeds source");
      return issues;
    }
    text = lines.slice(e.startLine - 1, e.endLine).join("\n");
  }
  if (!text.includes(normalize(e.quote)))
    add("QUOTE_MISMATCH", "quote", "Excerpt absent from selected text");
  return issues;
}

export function groundingIssues(
  input: IntentAnalysisInput,
  output: IntentAnalysisOutput,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  output.findings.forEach((finding, i) => {
    if (!input.requirements.some((r) => r.id === finding.requirementId))
      issues.push({
        code: "UNKNOWN_REQUIREMENT",
        path: ["findings", i, "requirementId"],
        message: "Unknown finding requirement",
      });
    finding.evidence.forEach((e, j) =>
      issues.push(...evidenceIssues(input, e, ["findings", i, "evidence", j])),
    );
  });
  return issues;
}

export function checkGrounding(
  ctx: z.RefinementCtx,
  field: string,
  input: IntentAnalysisInput,
  output: IntentAnalysisOutput,
) {
  for (const issue of groundingIssues(input, output)) {
    ctx.addIssue({
      code: "custom",
      params: { code: issue.code },
      path: [field, ...issue.path],
      message: issue.message,
    });
  }
}

export function validateAnalysisAgainstInput(
  input: unknown,
  output: unknown,
): ValidationResult<IntentAnalysisOutput> {
  const request = validateAnalysisInput(input);
  if (!request.success)
    return {
      success: false,
      issues: structuralIssues(request.error, "INVALID_INPUT", ["input"]),
    };
  const response = validateAnalysisOutput(output);
  if (!response.success)
    return {
      success: false,
      issues: structuralIssues(response.error, "INVALID_OUTPUT"),
    };
  const issues = groundingIssues(request.data, response.data);
  return issues.length
    ? { success: false, issues }
    : { success: true, data: response.data };
}
