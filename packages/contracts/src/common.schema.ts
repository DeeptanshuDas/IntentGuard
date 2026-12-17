import { z } from "zod";
import { MAX_CODE_CHARS } from "./constants.js";

export const NonEmptyStringSchema = z
  .string()
  .regex(/\S/, "Expected non-blank text");
export const IdentifierSchema = NonEmptyStringSchema;
export const BoundedTextSchema = z.string().max(MAX_CODE_CHARS);
export const CountSchema = z.int().nonnegative();
export const DurationMsSchema = z.number().nonnegative();
export const UnitIntervalSchema = z.number().min(0).max(1);
export const LineRangeSchema = z
  .strictObject({
    startLine: z.int().positive(),
    endLine: z.int().positive(),
  })
  .refine(({ startLine, endLine }) => startLine <= endLine, {
    path: ["endLine"],
    message: "End line precedes start line",
  });

export type NonEmptyString = z.infer<typeof NonEmptyStringSchema>;
export type Identifier = z.infer<typeof IdentifierSchema>;
export type BoundedText = z.infer<typeof BoundedTextSchema>;
export type Count = z.infer<typeof CountSchema>;
export type DurationMs = z.infer<typeof DurationMsSchema>;
export type UnitInterval = z.infer<typeof UnitIntervalSchema>;
export type LineRange = z.infer<typeof LineRangeSchema>;

// Shared by objects with inline optional endpoints.
export const OptionalLines = {
  startLine: LineRangeSchema.shape.startLine.optional(),
  endLine: LineRangeSchema.shape.endLine.optional(),
};

export function validLines({ startLine, endLine }: Partial<LineRange>) {
  return startLine === undefined
    ? endLine === undefined
    : endLine !== undefined && startLine <= endLine;
}
