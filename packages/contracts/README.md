# @repo/contracts

Private, source-exported TypeScript and Zod contracts for IntentGuard and IntentBench. Import from `@repo/contracts` in a TypeScript-aware workspace. Consumers can declare `"@repo/contracts": "workspace:*"`. There is no build step or generated client dependency.

```ts
import {
  validateAnalysisAgainstInput,
  type IntentAnalysisInput,
  type IntentAnalysisOutput,
} from "@repo/contracts";

const input: IntentAnalysisInput = {
  language: "typescript",
  domain: "inventory",
  requirements: [{ id: "REQ-001", description: "Do not decrement zero stock" }],
  codeBefore: "stock--;",
  codeAfter: "if (stock > 0) stock--;",
};

const output: IntentAnalysisOutput = {
  verdict: "PRESERVED",
  findings: [],
  missingContext: [],
  summary: "The guard skips the decrement when stock is zero.",
};

const result = validateAnalysisAgainstInput(input, output);
if (!result.success) console.log(result.issues);
```

## Analysis

`validateAnalysisInput` and `validateAnalysisOutput` return Zod safe-parse results. Canonical objects reject unknown fields at every level. Opaque IDs and explanations must contain non-whitespace text. All source strings are preserved.

- `PRESERVED` requires empty findings and missing context. Preservation applies only within the supplied scope.
- `VIOLATED` requires a confirmed finding with implementation evidence. An unresolved question elsewhere can coexist with a violation. A requirement quote alone is insufficient.
- `INSUFFICIENT_CONTEXT` requires a specific missing detail and zero confirmed findings. A hypothetical risk alone does not establish a violation.

`validateAnalysisAgainstInput` checks finding IDs and exact quotes, returning parsed data or issues with codes, paths and messages. Only comparison normalizes CRLF and CR to LF. Both line endpoints must be supplied together, positive, 1-based and inclusive. They index the selected string, including for diff text and requirement descriptions. A requirement's provenance range describes the original reference separately. A supplied path must match the known path. Diff citations have no file selector. Only related code uses `relatedCodeId` and only requirement citations use `requirementId`, each required for its source. Grounding establishes that an excerpt exists. It cannot establish that the excerpt violates the requirement.

The exported limits allow 100 requirements, 100 findings, 50 related snippets, 200,000 UTF-16 code units per source or diff, and 1,000,000 across all input string values including requirements and context. Optional raw invalid responses are capped at 32,000. These application limits give no model context-window guarantee.

## IntentBench

Records, reports and versioned run JSON require `schemaVersion: "1.0.0"`. Changes to a version require an explicit migration. Use `toModelInput(record)` to parse the record and return only its input. Keep expected answers, difficulty, provenance, variants and verification outside inference. This projection throws on invalid data and does not authorize a draft for execution.

`isVerifiedRecord` checks structure, grounding and verified metadata. Executable examples require test IDs. Manual review requires a nonblank rationale. The helper cannot prove tests ran, a review occurred or a public repository license grants permission. Exclude pending and rejected records from benchmarking and training export.

`validateDatasetBatch(records)` checks IDs and split overlap for families, repositories and pairs. Drafts may lack a split. Pass `{ finalized: true }` as the second argument before export to require verified, assigned records and complete pairs in one repository and family. Each pair contributes one `VALID` (preserved) and one `INVALID` (violated) example to `data.eligiblePairs`. `CONTEXT_REMOVED` (insufficient context) is excluded from the pair denominator.

## Predictions and reporting

`BenchmarkPredictionSchema` checks structure. `validatePredictionAgainstRecord(record, prediction)` additionally checks verification, record identity and grounding. A grounded abstention is a `VALID` prediction. `INVALID_OUTPUT` carries validation issues, and `PROVIDER_ERROR` carries an error code and message. Both count as incorrect for classification. Keep raw responses private and omit them from diagnostics.

Reports reconcile all three counts. Rates use fractional `value`, `numerator` and `denominator`, with the unrounded ratio when defined. Zero opportunities require zero numerator and null value. Unavailable optional evaluations use null. Macro F1 and mean latency are nullable aggregate observations. The evaluator will implement scoring.

| Metric                  | Denominator                                                    |
| ----------------------- | -------------------------------------------------------------- |
| Accuracy                | All records, including both failure statuses                   |
| JSON validity           | All records. Syntactically valid JSON can still fail grounding |
| Violation recall        | Expected violations                                            |
| False-positive rate     | Expected preserved records                                     |
| Counterfactual accuracy | Complete eligible pairs                                        |
| Abstention accuracy     | Expected insufficient-context records                          |
| Evidence accuracy       | Evidence assessments eligible for scoring                      |
| Mean latency            | Timed attempts, in milliseconds                                |

## Prisma 8 boundary

The persistence schemas validate application-owned payloads and relevant columns. They omit ORM relations and unrelated columns. Select those fields before parsing.

- `AnalysisRunSchema` grounds successful output against the snapshot. Other statuses have no output or verdict. `FeedbackSchema` reconciles the correction when output exists.
- `toDatasetRecord(record, { datasetVersionId, contentHash })` requires a split and throws on invalid writes. Canonical ID becomes `recordKey`, repository becomes `sourceRepository`, and verification status becomes `status`. Database IDs are separate. This projection is lossy. Keep full provenance, difficulty, variant and verification history in versioned JSONL or separate verification data. `VerificationResultDetailsSchema` accepts test IDs, rationale and an optional artifact reference.
- Training configuration carries parameters, and metrics carry finite numeric observations. Benchmark configuration identifies the split and evaluator version. Benchmark metrics store only the report's metrics. Keep provider-specific JSON under `extensions`. Never supply secrets. Common credential keys are rejected, but arbitrary values cannot be screened for secrets reliably.
- `toBenchmarkResult(record, prediction, databaseRecordId)` grounds valid answers and compares verdicts. Failures have null prediction and verdict, false correctness and a status-only error. Stored latency must fit nonnegative Prisma Int milliseconds. Fractional values are rejected at this boundary.
- `toEvidenceRow(input, evidence, { baseSha, headSha })` requires a grounded span and a path in the supplied input. Before uses the base revision and after uses the head. Other sources lack trusted file revision mapping. On `UNMAPPABLE_EVIDENCE`, keep the original evidence in the JSON output. A later service resolves requirement keys to requirement version IDs and enforces ownership.

No database connection, model call, dataset generation, metric computation or provider SDK is included. Hosted provider format mapping is deferred until the actual API contract is known.

## Checks from the workspace root

```sh
bun run --filter @repo/contracts test
bun run --filter @repo/contracts check-types
bun run check-types --filter=@repo/contracts
```

The Bun parity test reads the contract path from the database configuration as text and compares all seven Prisma enum sets. It skips when the database package is absent. No secrets, generated artifacts or external services are required.
