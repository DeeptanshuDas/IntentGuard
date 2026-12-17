import { z } from "zod";
import { CategorySchema } from "./constants.js";
import {
  IdentifierSchema,
  NonEmptyStringSchema,
  OptionalLines,
  validLines,
} from "./common.schema.js";

export const RequirementSourceSchema = z
  .strictObject({
    path: IdentifierSchema.optional(),
    id: IdentifierSchema.optional(),
    ...OptionalLines,
  })
  .refine(validLines, {
    path: ["startLine"],
    message: "Expected a complete ordered range",
  });

export const RequirementSchema = z.strictObject({
  id: IdentifierSchema,
  description: NonEmptyStringSchema,
  category: CategorySchema.optional(),
  source: RequirementSourceSchema.optional(),
});

export type RequirementSource = z.infer<typeof RequirementSourceSchema>;
export type Requirement = z.infer<typeof RequirementSchema>;
