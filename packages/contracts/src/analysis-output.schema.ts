import { z } from "zod";
import {
  CategorySchema,
  EvidenceSourceSchema,
  MAX_FINDINGS,
  SeveritySchema,
} from "./constants.js";
import {
  IdentifierSchema,
  NonEmptyStringSchema,
  OptionalLines,
  validLines,
} from "./common.schema.js";

export const EvidenceSchema = z
  .strictObject({
    source: EvidenceSourceSchema,
    quote: NonEmptyStringSchema,
    explanation: NonEmptyStringSchema,
    path: IdentifierSchema.optional(),
    relatedCodeId: IdentifierSchema.optional(),
    requirementId: IdentifierSchema.optional(),
    ...OptionalLines,
  })
  .refine(validLines, {
    path: ["startLine"],
    message: "Expected a complete ordered range",
  })
  .refine(
    (e) =>
      (e.source === "RELATED_CODE") === (e.relatedCodeId !== undefined) &&
      (e.source === "REQUIREMENT") === (e.requirementId !== undefined) &&
      !(e.source === "DIFF" && e.path !== undefined),
    { path: ["source"], message: "Invalid evidence selector" },
  );

export const FindingSchema = z.strictObject({
  requirementId: IdentifierSchema,
  category: CategorySchema,
  severity: SeveritySchema,
  evidence: z
    .array(EvidenceSchema)
    .min(1)
    .refine(
      (items) => items.some((e) => e.source !== "REQUIREMENT"),
      "Implementation evidence is required",
    ),
  businessImpact: NonEmptyStringSchema,
  suggestedFix: NonEmptyStringSchema,
});

export const IntentAnalysisOutputSchema = z.discriminatedUnion("verdict", [
  z.strictObject({
    verdict: z.literal("PRESERVED"),
    findings: z.tuple([]),
    missingContext: z.tuple([]),
    summary: NonEmptyStringSchema,
  }),
  z.strictObject({
    verdict: z.literal("VIOLATED"),
    findings: z
      .tuple([FindingSchema], FindingSchema)
      .refine((items) => items.length <= MAX_FINDINGS, "Too many findings"),
    missingContext: z.array(NonEmptyStringSchema),
    summary: NonEmptyStringSchema,
  }),
  z.strictObject({
    verdict: z.literal("INSUFFICIENT_CONTEXT"),
    findings: z.tuple([]),
    missingContext: z.tuple([NonEmptyStringSchema], NonEmptyStringSchema),
    summary: NonEmptyStringSchema,
  }),
]);

export type Evidence = z.infer<typeof EvidenceSchema>;
export type Finding = z.infer<typeof FindingSchema>;
export type IntentAnalysisOutput = z.infer<typeof IntentAnalysisOutputSchema>;
