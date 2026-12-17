import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  VerdictSchema,
  SeveritySchema,
  CategorySchema,
  RunStatusSchema,
  ReviewStatusSchema,
  DatasetSplitSchema,
  PredictionStatusSchema,
} from "@repo/contracts";

const database = resolve(import.meta.dir, "../../database");
const enums = {
  Verdict: VerdictSchema,
  Severity: SeveritySchema,
  Category: CategorySchema,
  RunStatus: RunStatusSchema,
  ReviewStatus: ReviewStatusSchema,
  DatasetSplit: DatasetSplitSchema,
  PredictionStatus: PredictionStatusSchema,
};

test.skipIf(!existsSync(database))(
  "Prisma parity for seven persisted enums (skipped if database package absent)",
  () => {
    // Inspect the path as text. Importing the config would load environment variables.
    const config = readFileSync(resolve(database, "prisma.config.ts"), "utf8");
    const path = config.match(
      /contract\s*:\s*\{[^}]*?\bpath\s*:\s*["']([^"']+\.prisma)["']/,
    )?.[1];
    if (!path) throw new Error("Missing Prisma contract path");
    const psl = readFileSync(resolve(database, path), "utf8").replace(
      /\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
      " ",
    );
    const blocks = new Map(
      Array.from(psl.matchAll(/\benum\s+(\w+)\s*\{([^}]*)\}/g), (m) => [
        m[1],
        m[2],
      ]),
    );
    for (const [name, schema] of Object.entries(enums)) {
      const body = blocks.get(name);
      if (!body) throw new Error("Missing enum " + name);
      expect(new Set(body.trim().split(/\s+/))).toEqual(
        new Set(schema.options),
      );
    }
  },
);
