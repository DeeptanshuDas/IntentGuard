import { z } from "zod";
import {
  LanguageSchema,
  MAX_RELATED_CODE,
  MAX_REQUIREMENTS,
  MAX_TOTAL_CHARS,
} from "./constants.js";
import {
  BoundedTextSchema,
  IdentifierSchema,
  NonEmptyStringSchema,
} from "./common.schema.js";
import { RequirementSchema } from "./requirement.schema.js";

export const DependencySchema = z.strictObject({
  name: IdentifierSchema,
  description: NonEmptyStringSchema.optional(),
  version: NonEmptyStringSchema.optional(),
});
export const RelatedCodeSchema = z.strictObject({
  id: IdentifierSchema,
  path: IdentifierSchema,
  code: BoundedTextSchema,
});

function uniqueIds(items: { id: string }[]) {
  return new Set(items.map((item) => item.id)).size === items.length;
}

export const AnalysisContextSchema = z.strictObject({
  beforePath: IdentifierSchema.optional(),
  afterPath: IdentifierSchema.optional(),
  dependencies: z.array(DependencySchema).optional(),
  relatedCode: z
    .array(RelatedCodeSchema)
    .max(MAX_RELATED_CODE)
    .refine(uniqueIds, "Duplicate related code ID")
    .optional(),
  assumptions: z.array(NonEmptyStringSchema).optional(),
});

// Count string values in the parsed, acyclic input, excluding JSON syntax and keys.
function textLength(value: unknown): number {
  if (typeof value === "string") return value.length;
  if (!value || typeof value !== "object") return 0;
  let total = 0;
  for (const field of Object.values(value)) total += textLength(field);
  return total;
}

export const IntentAnalysisInputSchema = z
  .strictObject({
    language: LanguageSchema,
    domain: IdentifierSchema,
    requirements: z
      .array(RequirementSchema)
      .min(1)
      .max(MAX_REQUIREMENTS)
      .refine(uniqueIds, "Duplicate requirement ID"),
    codeBefore: BoundedTextSchema,
    codeAfter: BoundedTextSchema,
    diff: BoundedTextSchema.optional(),
    context: AnalysisContextSchema.optional(),
  })
  .refine(
    (input) => /\S/.test(input.codeBefore) || /\S/.test(input.codeAfter),
    { path: ["codeAfter"], message: "At least one revision must contain code" },
  )
  .refine(
    (input) => textLength(input) <= MAX_TOTAL_CHARS,
    "Total input text limit exceeded",
  );

export type Dependency = z.infer<typeof DependencySchema>;
export type RelatedCode = z.infer<typeof RelatedCodeSchema>;
export type AnalysisContext = z.infer<typeof AnalysisContextSchema>;
export type IntentAnalysisInput = z.infer<typeof IntentAnalysisInputSchema>;
