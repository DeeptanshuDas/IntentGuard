import { z } from "zod";
import {
  DatasetSplitSchema,
  MAX_RAW_RESPONSE_CHARS,
  SchemaVersionSchema,
} from "./constants.js";
import {
  CountSchema,
  DurationMsSchema,
  IdentifierSchema,
  NonEmptyStringSchema,
  UnitIntervalSchema,
} from "./common.schema.js";
import { IntentAnalysisOutputSchema } from "./analysis-output.schema.js";
import { IntentBenchRecordSchema } from "./dataset.schema.js";
import {
  groundingIssues,
  structuralIssues,
  ValidationIssueSchema,
  type ValidationResult,
} from "./validation.js";

const model = {
  modelId: IdentifierSchema,
  modelRevision: IdentifierSchema.optional(),
};
const prediction = {
  ...model,
  recordId: IdentifierSchema,
  latencyMs: DurationMsSchema,
};
export const BenchmarkPredictionSchema = z.discriminatedUnion("status", [
  z.strictObject({
    ...prediction,
    status: z.literal("VALID"),
    output: IntentAnalysisOutputSchema,
  }),
  z.strictObject({
    ...prediction,
    status: z.literal("INVALID_OUTPUT"),
    issues: z.array(ValidationIssueSchema).min(1),
    rawResponse: z.string().max(MAX_RAW_RESPONSE_CHARS).optional(),
  }),
  z.strictObject({
    ...prediction,
    status: z.literal("PROVIDER_ERROR"),
    errorCode: IdentifierSchema,
    message: NonEmptyStringSchema,
  }),
]);
export type BenchmarkPrediction = z.infer<typeof BenchmarkPredictionSchema>;

export function validatePredictionAgainstRecord(
  record: unknown,
  value: unknown,
): ValidationResult<BenchmarkPrediction> {
  const target = IntentBenchRecordSchema.safeParse(record);
  if (!target.success)
    return {
      success: false,
      issues: structuralIssues(target.error, "INVALID_RECORD"),
    };
  if (target.data.verification.status !== "VERIFIED")
    return {
      success: false,
      issues: [
        {
          code: "UNVERIFIED_RECORD",
          path: ["verification", "status"],
          message: "Benchmarking requires a verified record",
        },
      ],
    };
  const parsed = BenchmarkPredictionSchema.safeParse(value);
  if (!parsed.success)
    return {
      success: false,
      issues: structuralIssues(parsed.error, "INVALID_PREDICTION"),
    };
  const result = parsed.data;
  if (target.data.id !== result.recordId)
    return {
      success: false,
      issues: [
        {
          code: "RECORD_MISMATCH",
          path: ["recordId"],
          message: "Prediction targets another record",
        },
      ],
    };
  if (result.status === "VALID") {
    const issues = groundingIssues(target.data.input, result.output);
    if (issues.length)
      return {
        success: false,
        issues: issues.map((issue) => ({
          ...issue,
          path: ["output", ...issue.path],
        })),
      };
  }
  return { success: true, data: result };
}

export const RateSchema = z
  .strictObject({
    value: UnitIntervalSchema.nullable(),
    numerator: CountSchema,
    denominator: CountSchema,
  })
  .refine(
    ({ numerator, denominator, value }) =>
      numerator <= denominator &&
      (denominator === 0
        ? value === null
        : value !== null &&
          Math.abs(value - numerator / denominator) <= Number.EPSILON),
    "Rate must agree with its counts",
  );

export const BenchmarkMetricsSchema = z.strictObject({
  macroF1: UnitIntervalSchema.nullable(),
  accuracy: RateSchema,
  violationRecall: RateSchema.nullable(),
  falsePositiveRate: RateSchema.nullable(),
  counterfactualPairAccuracy: RateSchema.nullable(),
  abstentionAccuracy: RateSchema.nullable(),
  evidenceAccuracy: RateSchema.nullable(),
  jsonValidityRate: RateSchema.nullable(),
  meanLatencyMs: DurationMsSchema.nullable(),
});

export const BenchmarkReportSchema = z
  .strictObject({
    schemaVersion: SchemaVersionSchema,
    runId: IdentifierSchema,
    ...model,
    datasetVersion: IdentifierSchema,
    split: DatasetSplitSchema,
    timestamp: z.iso.datetime({ offset: true }),
    totalRecords: CountSchema,
    successfulPredictions: CountSchema,
    invalidOutputs: CountSchema,
    providerErrors: CountSchema,
    metrics: BenchmarkMetricsSchema,
  })
  .superRefine((r, ctx) => {
    if (
      r.totalRecords !==
      r.successfulPredictions + r.invalidOutputs + r.providerErrors
    )
      ctx.addIssue({
        code: "custom",
        path: ["totalRecords"],
        message: "Execution counts do not reconcile",
      });
    const { accuracy, jsonValidityRate, counterfactualPairAccuracy } =
      r.metrics;
    if (
      accuracy.denominator !== r.totalRecords ||
      accuracy.numerator > r.successfulPredictions
    )
      ctx.addIssue({
        code: "custom",
        path: ["metrics", "accuracy"],
        message: "Accuracy must include failures as incorrect",
      });
    if (
      jsonValidityRate &&
      (jsonValidityRate.denominator !== r.totalRecords ||
        jsonValidityRate.numerator < r.successfulPredictions ||
        jsonValidityRate.numerator > r.totalRecords - r.providerErrors)
    )
      ctx.addIssue({
        code: "custom",
        path: ["metrics", "jsonValidityRate"],
        message: "JSON rate conflicts with execution counts",
      });
    if (
      counterfactualPairAccuracy &&
      counterfactualPairAccuracy.denominator * 2 > r.totalRecords
    )
      ctx.addIssue({
        code: "custom",
        path: ["metrics", "counterfactualPairAccuracy"],
        message: "Too many complete pairs",
      });
  });
export type Rate = z.infer<typeof RateSchema>;
export type BenchmarkMetrics = z.infer<typeof BenchmarkMetricsSchema>;
export type BenchmarkReport = z.infer<typeof BenchmarkReportSchema>;
