import { z } from "zod";
import {
  CategorySchema,
  DatasetSplitSchema,
  DifficultySchema,
  ProvenanceSourceSchema,
  ReviewStatusSchema,
  SchemaVersionSchema,
  VariantSchema,
  VerificationMethodSchema,
  type DatasetSplit,
} from "./constants.js";
import { IdentifierSchema, NonEmptyStringSchema } from "./common.schema.js";
import { IntentAnalysisInputSchema } from "./analysis-input.schema.js";
import { IntentAnalysisOutputSchema } from "./analysis-output.schema.js";
import {
  checkGrounding,
  structuralIssues,
  type ValidationIssue,
  type ValidationResult,
} from "./validation.js";

export const VerificationDetailsSchema = z.strictObject({
  testCaseIds: z.array(IdentifierSchema),
  rationale: NonEmptyStringSchema,
  artifactRef: IdentifierSchema.optional(),
});
export const VerificationSchema = VerificationDetailsSchema.extend({
  method: VerificationMethodSchema,
  status: ReviewStatusSchema,
}).refine(
  (v) =>
    v.status !== "VERIFIED" ||
    v.method !== "EXECUTABLE_TEST" ||
    v.testCaseIds.length > 0,
  {
    path: ["testCaseIds"],
    message: "Verified executable records require test IDs",
  },
);

export const ProvenanceSchema = z
  .strictObject({
    source: ProvenanceSourceSchema,
    sourceRef: IdentifierSchema.optional(),
    license: NonEmptyStringSchema.optional(),
    parentRecordId: IdentifierSchema.optional(),
    mutationOperator: NonEmptyStringSchema.optional(),
  })
  .refine(
    (p) => p.source !== "PUBLIC_REPOSITORY" || (p.sourceRef && p.license),
    "Public repository requires a reference and license",
  );

const variantVerdict = {
  VALID: "PRESERVED",
  INVALID: "VIOLATED",
  CONTEXT_REMOVED: "INSUFFICIENT_CONTEXT",
} as const;

export const IntentBenchRecordSchema = z
  .strictObject({
    schemaVersion: SchemaVersionSchema,
    id: IdentifierSchema,
    familyId: IdentifierSchema,
    repositoryId: IdentifierSchema,
    pairId: IdentifierSchema.optional(),
    variant: VariantSchema.optional(),
    category: CategorySchema,
    difficulty: DifficultySchema,
    split: DatasetSplitSchema.optional(),
    input: IntentAnalysisInputSchema,
    expectedOutput: IntentAnalysisOutputSchema,
    verification: VerificationSchema,
    provenance: ProvenanceSchema,
  })
  .refine((r) => (r.pairId === undefined) === (r.variant === undefined), {
    path: ["pairId"],
    message: "Supply pairId and variant together",
  })
  .refine(
    (r) => !r.variant || variantVerdict[r.variant] === r.expectedOutput.verdict,
    { path: ["variant"], message: "Variant disagrees with expected verdict" },
  )
  .superRefine((r, ctx) =>
    checkGrounding(ctx, "expectedOutput", r.input, r.expectedOutput),
  );

export type VerificationDetails = z.infer<typeof VerificationDetailsSchema>;
export type Verification = z.infer<typeof VerificationSchema>;
export type Provenance = z.infer<typeof ProvenanceSchema>;
export type IntentBenchRecord = z.infer<typeof IntentBenchRecordSchema>;

export function isVerifiedRecord(value: unknown): boolean {
  const parsed = IntentBenchRecordSchema.safeParse(value);
  return parsed.success && parsed.data.verification.status === "VERIFIED";
}

export function toModelInput(record: unknown) {
  return IntentBenchRecordSchema.parse(record).input;
}

const groupCodes = {
  familyId: "FAMILY_OVERLAP",
  repositoryId: "REPOSITORY_OVERLAP",
  pairId: "PAIR_OVERLAP",
} as const;
export function validateDatasetBatch(
  values: readonly unknown[],
  { finalized = false } = {},
): ValidationResult<{
  records: IntentBenchRecord[];
  eligiblePairs: { valid: IntentBenchRecord; invalid: IntentBenchRecord }[];
}> {
  const issues: ValidationIssue[] = [];
  const records: IntentBenchRecord[] = [];
  const ids = new Set<string>();
  const groups = {
    familyId: new Map<string, DatasetSplit>(),
    repositoryId: new Map<string, DatasetSplit>(),
    pairId: new Map<string, DatasetSplit>(),
  };
  const pairs = new Map<
    string,
    { first: number; members: IntentBenchRecord[] }
  >();
  values.forEach((value, i) => {
    const result = IntentBenchRecordSchema.safeParse(value);
    if (!result.success) {
      issues.push(...structuralIssues(result.error, "INVALID_RECORD", [i]));
      return;
    }
    const record = result.data;
    records.push(record);
    if (ids.has(record.id))
      issues.push({
        code: "DUPLICATE_ID",
        path: [i, "id"],
        message: "Duplicate record ID",
      });
    ids.add(record.id);
    if (finalized && record.verification.status !== "VERIFIED")
      issues.push({
        code: "UNVERIFIED_RECORD",
        path: [i, "verification", "status"],
        message: "Final records require verification",
      });
    if (!record.split) {
      if (finalized)
        issues.push({
          code: "UNASSIGNED_SPLIT",
          path: [i, "split"],
          message: "Final records require a split",
        });
    } else {
      for (const key of ["familyId", "repositoryId", "pairId"] as const) {
        const id = record[key];
        if (!id) continue;
        const previous = groups[key].get(id);
        if (previous && previous !== record.split)
          issues.push({
            code: groupCodes[key],
            path: [i, key],
            message: "Group spans multiple splits",
          });
        else groups[key].set(id, record.split);
      }
    }
    if (record.pairId) {
      const pair = pairs.get(record.pairId) ?? { first: i, members: [] };
      pair.members.push(record);
      pairs.set(record.pairId, pair);
    }
  });
  const eligiblePairs = [];
  for (const { first, members } of pairs.values()) {
    const candidates = members.filter((r) => r.variant !== "CONTEXT_REMOVED");
    const valid = candidates.find((r) => r.variant === "VALID");
    const invalid = candidates.find((r) => r.variant === "INVALID");
    if (
      candidates.length !== 2 ||
      !valid ||
      !invalid ||
      members.some(
        (r) =>
          r.familyId !== valid.familyId ||
          r.repositoryId !== valid.repositoryId,
      )
    ) {
      if (finalized)
        issues.push({
          code: "INVALID_PAIR",
          path: [first, "pairId"],
          message:
            "Expected one valid and one invalid member of the same family and repository",
        });
    } else if (
      candidates.every((r) => r.split && r.verification.status === "VERIFIED")
    ) {
      eligiblePairs.push({ valid, invalid });
    }
  }
  return issues.length
    ? { success: false, issues }
    : { success: true, data: { records, eligiblePairs } };
}
