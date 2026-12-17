import { z } from "zod";

export const CONTRACT_VERSION = "1.0.0";
export const MAX_REQUIREMENTS = 100;
export const MAX_FINDINGS = 100;
export const MAX_RELATED_CODE = 50;
export const MAX_CODE_CHARS = 200_000;
export const MAX_TOTAL_CHARS = 1_000_000;
export const MAX_RAW_RESPONSE_CHARS = 32_000;

export const VERDICTS = [
  "PRESERVED",
  "VIOLATED",
  "INSUFFICIENT_CONTEXT",
] as const;
export const CATEGORIES = [
  "IDEMPOTENCY",
  "AUTHORIZATION",
  "ATOMICITY",
  "STATE_TRANSITION",
  "DATA_INTEGRITY",
  "BUSINESS_CONSTRAINT",
] as const;
export const SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;
export const DATASET_SPLITS = ["TRAIN", "VALIDATION", "TEST"] as const;
export const RUN_STATUSES = [
  "PENDING",
  "RUNNING",
  "SUCCEEDED",
  "FAILED",
  "CANCELLED",
] as const;
export const REVIEW_STATUSES = ["PENDING", "VERIFIED", "REJECTED"] as const;
export const PREDICTION_STATUSES = [
  "VALID",
  "INVALID_OUTPUT",
  "PROVIDER_ERROR",
] as const;

export const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"] as const;
export const VERIFICATION_METHODS = [
  "EXECUTABLE_TEST",
  "MANUAL_REVIEW",
] as const;
export const EVIDENCE_SOURCES = [
  "CODE_BEFORE",
  "CODE_AFTER",
  "RELATED_CODE",
  "DIFF",
  "REQUIREMENT",
] as const;
export const VARIANTS = ["VALID", "INVALID", "CONTEXT_REMOVED"] as const;
export const PROVENANCE_SOURCES = [
  "MANUAL",
  "MUTATION",
  "ADAPTION",
  "PUBLIC_REPOSITORY",
] as const;

export const SchemaVersionSchema = z.literal(CONTRACT_VERSION);
export const LanguageSchema = z.literal("typescript");
export const VerdictSchema = z.enum(VERDICTS);
export const CategorySchema = z.enum(CATEGORIES);
export const ViolationCategorySchema = CategorySchema;
export const SeveritySchema = z.enum(SEVERITIES);
export const DatasetSplitSchema = z.enum(DATASET_SPLITS);
export const RunStatusSchema = z.enum(RUN_STATUSES);
export const ReviewStatusSchema = z.enum(REVIEW_STATUSES);
export const PredictionStatusSchema = z.enum(PREDICTION_STATUSES);
export const DifficultySchema = z.enum(DIFFICULTIES);
export const VerificationMethodSchema = z.enum(VERIFICATION_METHODS);
export const EvidenceSourceSchema = z.enum(EVIDENCE_SOURCES);
export const VariantSchema = z.enum(VARIANTS);
export const ProvenanceSourceSchema = z.enum(PROVENANCE_SOURCES);

export type SchemaVersion = z.infer<typeof SchemaVersionSchema>;
export type Language = z.infer<typeof LanguageSchema>;
export type Verdict = z.infer<typeof VerdictSchema>;
export type Category = z.infer<typeof CategorySchema>;
export type ViolationCategory = z.infer<typeof ViolationCategorySchema>;
export type Severity = z.infer<typeof SeveritySchema>;
export type DatasetSplit = z.infer<typeof DatasetSplitSchema>;
export type RunStatus = z.infer<typeof RunStatusSchema>;
export type ReviewStatus = z.infer<typeof ReviewStatusSchema>;
export type PredictionStatus = z.infer<typeof PredictionStatusSchema>;
export type Difficulty = z.infer<typeof DifficultySchema>;
export type VerificationMethod = z.infer<typeof VerificationMethodSchema>;
export type EvidenceSource = z.infer<typeof EvidenceSourceSchema>;
export type Variant = z.infer<typeof VariantSchema>;
export type ProvenanceSource = z.infer<typeof ProvenanceSourceSchema>;
