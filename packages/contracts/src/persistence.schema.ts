import { z } from "zod";
import {
  CategorySchema,
  DatasetSplitSchema,
  PredictionStatusSchema,
  ReviewStatusSchema,
  RunStatusSchema,
  SchemaVersionSchema,
  VerdictSchema,
} from "./constants.js";
import {
  IdentifierSchema,
  LineRangeSchema,
  NonEmptyStringSchema,
} from "./common.schema.js";
import { IntentAnalysisInputSchema } from "./analysis-input.schema.js";
import {
  EvidenceSchema,
  IntentAnalysisOutputSchema,
} from "./analysis-output.schema.js";
import {
  IntentBenchRecordSchema,
  VerificationDetailsSchema,
} from "./dataset.schema.js";
import {
  BenchmarkMetricsSchema,
  validatePredictionAgainstRecord,
} from "./benchmark.schema.js";
import {
  checkGrounding,
  evidenceIssues,
  structuralIssues,
  type ValidationResult,
} from "./validation.js";

const latency = z.int32().nonnegative().nullish();

export const AnalysisRunSchema = z
  .strictObject({
    inputSnapshot: IntentAnalysisInputSchema,
    output: IntentAnalysisOutputSchema.nullish(),
    verdict: VerdictSchema.nullish(),
    status: RunStatusSchema,
    error: NonEmptyStringSchema.nullish(),
    latencyMs: latency,
  })
  .superRefine((run, ctx) => {
    if (run.status === "SUCCEEDED") {
      if (
        !run.output ||
        run.verdict !== run.output.verdict ||
        run.error != null
      )
        ctx.addIssue({
          code: "custom",
          path: ["verdict"],
          message:
            "Success requires matching output and verdict without an error",
        });
      if (run.output)
        checkGrounding(ctx, "output", run.inputSnapshot, run.output);
    } else if (run.output != null || run.verdict != null) {
      ctx.addIssue({
        code: "custom",
        path: ["verdict"],
        message: "Only successful runs have business results",
      });
    }
  });

export const FeedbackSchema = z
  .strictObject({
    correctedVerdict: VerdictSchema,
    correctedOutput: IntentAnalysisOutputSchema.nullish(),
    status: ReviewStatusSchema.optional(),
    explanation: NonEmptyStringSchema.optional(),
  })
  .refine(
    (f) =>
      !f.correctedOutput || f.correctedOutput.verdict === f.correctedVerdict,
    { path: ["correctedVerdict"], message: "Correction verdict mismatch" },
  );

export const DatasetWriteMetadataSchema = z.strictObject({
  datasetVersionId: IdentifierSchema,
  contentHash: IdentifierSchema,
});
export const DatasetRecordSchema = DatasetWriteMetadataSchema.extend({
  id: IdentifierSchema.optional(),
  feedbackId: IdentifierSchema.nullish(),
  recordKey: IdentifierSchema,
  familyId: IdentifierSchema,
  pairId: IdentifierSchema.nullish(),
  sourceRepository: IdentifierSchema.nullish(),
  category: CategorySchema,
  split: DatasetSplitSchema,
  input: IntentAnalysisInputSchema,
  expectedOutput: IntentAnalysisOutputSchema,
  expectedVerdict: VerdictSchema,
  status: ReviewStatusSchema,
})
  .refine((r) => r.expectedVerdict === r.expectedOutput.verdict, {
    path: ["expectedVerdict"],
    message: "Expected verdict mismatch",
  })
  .superRefine((r, ctx) =>
    checkGrounding(ctx, "expectedOutput", r.input, r.expectedOutput),
  );

export function toDatasetRecord(value: unknown, metadata: unknown) {
  const r = IntentBenchRecordSchema.parse(value);
  return DatasetRecordSchema.parse({
    ...DatasetWriteMetadataSchema.parse(metadata),
    recordKey: r.id,
    familyId: r.familyId,
    pairId: r.pairId ?? null,
    sourceRepository: r.repositoryId,
    status: r.verification.status,
    category: r.category,
    split: r.split,
    input: r.input,
    expectedOutput: r.expectedOutput,
    expectedVerdict: r.expectedOutput.verdict,
  });
}

export const VerificationResultDetailsSchema =
  VerificationDetailsSchema.nullable();

// Reject cycles, non-JSON containers and common credential fields before traversing with Zod.
function plainData(value: unknown, ancestors = new Set<object>()): boolean {
  if (value === null || typeof value !== "object") return true;
  if (ancestors.has(value)) return false;
  if (Array.isArray(value) && Object.keys(value).length !== value.length)
    return false;
  if (
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) !== Object.prototype &&
    Object.getPrototypeOf(value) !== null
  )
    return false;
  ancestors.add(value);
  for (const key of Reflect.ownKeys(value)) {
    if (Array.isArray(value) && key === "length") continue;
    const field = Object.getOwnPropertyDescriptor(value, key);
    if (
      typeof key !== "string" ||
      !field?.enumerable ||
      !("value" in field) ||
      /^(?:api[_-]?key|password|(?:client[_-]?)?secret|authorization|credentials?|(?:(?:access|refresh|auth)[_-]?)?token)$/i.test(
        key,
      ) ||
      !plainData(field.value, ancestors)
    )
      return false;
  }
  ancestors.delete(value);
  return true;
}

const plainObject = z.unknown().refine((value) => plainData(value), {
  abort: true,
  message: "Expected plain JSON without credentials",
});
export const ExtensionsSchema = plainObject.pipe(
  z.record(IdentifierSchema, z.json()),
);

const versioned = {
  schemaVersion: SchemaVersionSchema,
  extensions: ExtensionsSchema.optional(),
};
export const TrainingConfigurationSchema = z.strictObject({
  ...versioned,
  parameters: plainObject.pipe(
    z.record(
      IdentifierSchema,
      z.union([z.number(), z.boolean(), NonEmptyStringSchema]),
    ),
  ),
});
export const TrainingMetricsSchema = z.strictObject({
  ...versioned,
  observations: z
    .record(IdentifierSchema, z.number())
    .refine((o) => Object.keys(o).length > 0, "Expected measurements"),
});
export const TrainingRunSchema = z.strictObject({
  configuration: TrainingConfigurationSchema,
  metrics: TrainingMetricsSchema.nullish(),
});
export const BenchmarkConfigurationSchema = z.strictObject({
  ...versioned,
  split: DatasetSplitSchema,
  evaluatorVersion: IdentifierSchema,
});
export const BenchmarkRunSchema = z.strictObject({
  configuration: BenchmarkConfigurationSchema,
  metrics: BenchmarkMetricsSchema.nullish(),
});

export const BenchmarkResultSchema = z
  .strictObject({
    recordId: IdentifierSchema,
    status: PredictionStatusSchema,
    prediction: IntentAnalysisOutputSchema.nullish(),
    predictedVerdict: VerdictSchema.nullish(),
    correct: z.boolean(),
    evidenceCorrect: z.boolean().nullish(),
    latencyMs: latency,
    error: NonEmptyStringSchema.nullish(),
  })
  .refine(
    (r) =>
      r.status === "VALID"
        ? r.prediction != null &&
          r.predictedVerdict === r.prediction.verdict &&
          r.error == null
        : r.prediction == null &&
          r.predictedVerdict == null &&
          !r.correct &&
          !r.evidenceCorrect,
    {
      path: ["prediction"],
      message: "Prediction fields conflict with execution status",
    },
  );

export function toBenchmarkResult(
  record: unknown,
  value: unknown,
  databaseRecordId: unknown,
): ValidationResult<BenchmarkResult> {
  const result = validatePredictionAgainstRecord(record, value);
  if (!result.success) return result;
  const p = result.data;
  const prediction = p.status === "VALID" ? p.output : null;
  const row = BenchmarkResultSchema.safeParse({
    recordId: databaseRecordId,
    status: p.status,
    latencyMs: p.latencyMs,
    prediction,
    predictedVerdict: prediction?.verdict ?? null,
    correct:
      prediction?.verdict ===
      IntentBenchRecordSchema.parse(record).expectedOutput.verdict,
    error: p.status === "VALID" ? null : p.status,
  });
  if (!row.success)
    return {
      success: false,
      issues: structuralIssues(row.error, "INVALID_PREDICTION"),
    };
  return { success: true, data: row.data };
}

export const EvidenceRowSchema = LineRangeSchema.safeExtend({
  filePath: IdentifierSchema,
  commitSha: IdentifierSchema,
  snippet: NonEmptyStringSchema,
  explanation: NonEmptyStringSchema,
});
export const RevisionMetadataSchema = z.strictObject({
  baseSha: IdentifierSchema.optional(),
  headSha: IdentifierSchema.optional(),
});

export function toEvidenceRow(
  input: unknown,
  evidence: unknown,
  revisions?: unknown,
): ValidationResult<EvidenceRow> {
  const request = IntentAnalysisInputSchema.safeParse(input);
  const parsed = EvidenceSchema.safeParse(evidence);
  const metadata = RevisionMetadataSchema.safeParse(revisions);
  const failure = (field: string): ValidationResult<EvidenceRow> => ({
    success: false,
    issues: [
      {
        code: "UNMAPPABLE_EVIDENCE",
        path: [field],
        message: "A grounded file span and trusted revision are required",
      },
    ],
  });
  if (!request.success) return failure("input");
  if (!parsed.success) return failure("evidence");
  if (!metadata.success) return failure("revisions");
  const e = parsed.data;
  if (e.source !== "CODE_BEFORE" && e.source !== "CODE_AFTER")
    return failure("source");
  if (e.startLine === undefined || e.endLine === undefined)
    return failure("startLine");
  const before = e.source === "CODE_BEFORE";
  const filePath = before
    ? request.data.context?.beforePath
    : request.data.context?.afterPath;
  const commitSha = before ? metadata.data.baseSha : metadata.data.headSha;
  if (!filePath) return failure("path");
  if (!commitSha) return failure(before ? "baseSha" : "headSha");
  const issue = evidenceIssues(request.data, e, [])[0];
  if (issue) return failure(String(issue.path[0]));
  return {
    success: true,
    data: EvidenceRowSchema.parse({
      filePath,
      commitSha,
      startLine: e.startLine,
      endLine: e.endLine,
      snippet: e.quote,
      explanation: e.explanation,
    }),
  };
}

export type AnalysisRun = z.infer<typeof AnalysisRunSchema>;
export type Feedback = z.infer<typeof FeedbackSchema>;
export type DatasetWriteMetadata = z.infer<typeof DatasetWriteMetadataSchema>;
export type DatasetRecord = z.infer<typeof DatasetRecordSchema>;
export type VerificationResultDetails = z.infer<
  typeof VerificationResultDetailsSchema
>;
export type Extensions = z.infer<typeof ExtensionsSchema>;
export type TrainingConfiguration = z.infer<typeof TrainingConfigurationSchema>;
export type TrainingMetrics = z.infer<typeof TrainingMetricsSchema>;
export type TrainingRun = z.infer<typeof TrainingRunSchema>;
export type BenchmarkConfiguration = z.infer<
  typeof BenchmarkConfigurationSchema
>;
export type BenchmarkRun = z.infer<typeof BenchmarkRunSchema>;
export type BenchmarkResult = z.infer<typeof BenchmarkResultSchema>;
export type RevisionMetadata = z.infer<typeof RevisionMetadataSchema>;
export type EvidenceRow = z.infer<typeof EvidenceRowSchema>;
