import { expect, test } from "bun:test";
import {
  IntentBenchRecordSchema,
  isVerifiedRecord,
  toModelInput,
  validateDatasetBatch,
  validatePredictionAgainstRecord,
} from "@repo/contracts";
import { record, valid, removed, input, prediction } from "./fixtures.js";

test("verified and draft metadata stay out of requests", () => {
  expect(isVerifiedRecord(record)).toBe(true);
  expect(toModelInput(record)).toEqual(input);
  expect(toModelInput(record)).not.toBe(input);
  for (const status of ["PENDING", "REJECTED"]) {
    const draft = {
      ...record,
      verification: { ...record.verification, status, testCaseIds: [] },
    };
    expect(IntentBenchRecordSchema.safeParse(draft).success).toBe(true);
    expect(isVerifiedRecord(draft)).toBe(false);
    expect(validatePredictionAgainstRecord(draft, prediction).success).toBe(
      false,
    );
    expect(
      validateDatasetBatch([draft, valid], { finalized: true }).success,
    ).toBe(false);
  }
});
test("manual verification and public provenance", () => {
  expect(
    isVerifiedRecord({
      ...record,
      verification: {
        ...record.verification,
        method: "MANUAL_REVIEW",
        testCaseIds: [],
      },
      provenance: {
        source: "PUBLIC_REPOSITORY",
        sourceRef: "repo@revision",
        license: "MIT",
      },
    }),
  ).toBe(true);
});
for (const [name, fields] of Object.entries({
  "variant mismatch": { variant: "VALID" },
  "missing variant": { variant: undefined },
  "missing pair": { pairId: undefined },
  "no test cases": {
    verification: { ...record.verification, testCaseIds: [] },
  },
  "blank rationale": {
    verification: {
      ...record.verification,
      method: "MANUAL_REVIEW",
      rationale: " ",
    },
  },
  "public without license": {
    provenance: { source: "PUBLIC_REPOSITORY", sourceRef: "repo" },
  },
  "public without source": {
    provenance: { source: "PUBLIC_REPOSITORY", license: "MIT" },
  },
  "ungrounded expected output": { input: { ...input, codeAfter: "other();" } },
  "unknown version": { schemaVersion: "2.0.0" },
  "nested answer": { input: { ...input, expectedVerdict: "VIOLATED" } },
}))
  test("invalid record " + name, () => {
    const value = { ...record, ...fields };
    expect(isVerifiedRecord(value)).toBe(false);
    expect(() => toModelInput(value)).toThrow();
  });

test("all overlap and duplicate checks report their own codes", () => {
  const result = validateDatasetBatch([
    record,
    { ...valid, id: record.id, split: "TRAIN" },
  ]);
  expect(result.success).toBe(false);
  if (!result.success)
    expect(result.issues.map((i) => i.code)).toEqual([
      "DUPLICATE_ID",
      "FAMILY_OVERLAP",
      "REPOSITORY_OVERLAP",
      "PAIR_OVERLAP",
    ]);
});
const standalone = {
  ...valid,
  id: "standalone",
  pairId: undefined,
  variant: undefined,
  familyId: "other",
  split: "TRAIN",
};
test("repository isolation applies independently of family and pair", () => {
  expect(validateDatasetBatch([record, standalone]).success).toBe(false);
  expect(
    validateDatasetBatch(
      [record, valid, { ...standalone, repositoryId: "different" }],
      { finalized: true },
    ).success,
  ).toBe(true);
});
test("unassigned records are draft only", () => {
  const draft = { ...standalone, split: undefined };
  expect(validateDatasetBatch([draft]).success).toBe(true);
  expect(validateDatasetBatch([draft], { finalized: true })).toMatchObject({
    success: false,
    issues: [{ code: "UNASSIGNED_SPLIT" }],
  });
});
test("finalized pairs exclude context-removed rows and reject duplicates and incomplete pairs", () => {
  const result = validateDatasetBatch([record, removed, valid], {
    finalized: true,
  });
  expect(result.success && result.data.eligiblePairs).toEqual([
    { valid, invalid: record },
  ]);
  for (const batch of [
    [record],
    [record, { ...record, id: "another" }],
    [record, { ...valid, split: "TRAIN" }],
    [record, valid, { ...valid, id: "extra" }],
    [record, { ...valid, familyId: "unrelated" }],
  ])
    expect(validateDatasetBatch(batch, { finalized: true }).success).toBe(
      false,
    );
});
