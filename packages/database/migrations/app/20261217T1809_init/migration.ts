#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/92c6c8343e2cbfbb2c98ebdb91840c3635ecb3a5b80ce48d40e2568213a49454/contract';
import endContract from '../../snapshots/92c6c8343e2cbfbb2c98ebdb91840c3635ecb3a5b80ce48d40e2568213a49454/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'AnalysisRun',
        columns: [
          col('baseSha', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('completedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('error', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('headSha', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('inputSnapshot', 'json', { notNull: true, codecRef: { codecId: 'pg/json@1' } }),
          col('latencyMs', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('modelVersionId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('output', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('pullRequestId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('verdict', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'AnalysisRun_status_check_4b6cd632',
            sql`"status" IN ('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED')`,
          ),
          checkExpression(
            'AnalysisRun_verdict_check_291e31d7',
            sql`"verdict" IN ('PRESERVED', 'VIOLATED', 'INSUFFICIENT_CONTEXT')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'BenchmarkResult',
        columns: [
          col('benchmarkRunId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('correct', 'bool', { notNull: true, codecRef: { codecId: 'pg/bool@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('error', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('evidenceCorrect', 'bool', { codecRef: { codecId: 'pg/bool@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('latencyMs', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('predictedVerdict', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('prediction', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('recordId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'BenchmarkResult_predictedVerdict_check_3af7637e',
            sql`"predictedVerdict" IN ('PRESERVED', 'VIOLATED', 'INSUFFICIENT_CONTEXT')`,
          ),
          checkExpression(
            'BenchmarkResult_status_check_da4e017b',
            sql`"status" IN ('VALID', 'INVALID_OUTPUT', 'PROVIDER_ERROR')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'BenchmarkRun',
        columns: [
          col('completedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('configuration', 'json', { notNull: true, codecRef: { codecId: 'pg/json@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('datasetVersionId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('evaluatorVersion', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('metrics', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('modelVersionId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('split', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'BenchmarkRun_split_check_b595c5d0',
            sql`"split" IN ('TRAIN', 'VALIDATION', 'TEST')`,
          ),
          checkExpression(
            'BenchmarkRun_status_check_4b6cd632',
            sql`"status" IN ('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Dataset',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'DatasetRecord',
        columns: [
          col('category', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('contentHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('datasetVersionId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('expectedOutput', 'json', { notNull: true, codecRef: { codecId: 'pg/json@1' } }),
          col('expectedVerdict', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('familyId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('feedbackId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('input', 'json', { notNull: true, codecRef: { codecId: 'pg/json@1' } }),
          col('pairId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('recordKey', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sourceRepository', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('split', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'DatasetRecord_category_check_09e4677b',
            sql`"category" IN ('IDEMPOTENCY', 'AUTHORIZATION', 'ATOMICITY', 'STATE_TRANSITION', 'DATA_INTEGRITY', 'BUSINESS_CONSTRAINT')`,
          ),
          checkExpression(
            'DatasetRecord_expectedVerdict_check_6052940b',
            sql`"expectedVerdict" IN ('PRESERVED', 'VIOLATED', 'INSUFFICIENT_CONTEXT')`,
          ),
          checkExpression(
            'DatasetRecord_split_check_b595c5d0',
            sql`"split" IN ('TRAIN', 'VALIDATION', 'TEST')`,
          ),
          checkExpression(
            'DatasetRecord_status_check_0760bcc2',
            sql`"status" IN ('PENDING', 'VERIFIED', 'REJECTED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'DatasetVersion',
        columns: [
          col('artifactUri', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('datasetId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('frozenAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('manifestHash', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('schemaVersion', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('version', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Evidence',
        columns: [
          col('commitSha', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('endLine', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('explanation', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('filePath', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('findingId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('snippet', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('startLine', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Feedback',
        columns: [
          col('authorId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('correctedOutput', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('correctedVerdict', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('explanation', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('findingId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'Feedback_correctedVerdict_check_44616b5d',
            sql`"correctedVerdict" IN ('PRESERVED', 'VIOLATED', 'INSUFFICIENT_CONTEXT')`,
          ),
          checkExpression(
            'Feedback_status_check_0760bcc2',
            sql`"status" IN ('PENDING', 'VERIFIED', 'REJECTED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Finding',
        columns: [
          col('analysisRunId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('businessImpact', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('category', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('explanation', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('requirementVersionId', 'text', {
            notNull: true,
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('severity', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('suggestedFix', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'Finding_category_check_09e4677b',
            sql`"category" IN ('IDEMPOTENCY', 'AUTHORIZATION', 'ATOMICITY', 'STATE_TRANSITION', 'DATA_INTEGRITY', 'BUSINESS_CONSTRAINT')`,
          ),
          checkExpression(
            'Finding_severity_check_5e5a5e80',
            sql`"severity" IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ModelVersion',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('license', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('modelRef', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('provider', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('revision', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('trainingRunId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('version', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('weightsUri', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Project',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('ownerId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'PullRequest',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('number', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('repositoryId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Repository',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('defaultBranch', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('fullName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('githubId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('projectId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Requirement',
        columns: [
          col('active', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('projectId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'RequirementVersion',
        columns: [
          col('category', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('requirementId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sourceUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('version', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'RequirementVersion_category_check_09e4677b',
            sql`"category" IN ('IDEMPOTENCY', 'AUTHORIZATION', 'ATOMICITY', 'STATE_TRANSITION', 'DATA_INTEGRITY', 'BUSINESS_CONSTRAINT')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'TrainingRun',
        columns: [
          col('baseModel', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('completedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('configuration', 'json', { notNull: true, codecRef: { codecId: 'pg/json@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('datasetVersionId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('error', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('externalRunId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('metrics', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'TrainingRun_status_check_4b6cd632',
            sql`"status" IN ('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'User',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'VerificationResult',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('details', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('method', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('passed', 'bool', { notNull: true, codecRef: { codecId: 'pg/bool@1' } }),
          col('recordId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('verifierVersion', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'BenchmarkResult',
        constraint: 'BenchmarkResult_benchmarkRunId_recordId_key',
        columns: ['benchmarkRunId', 'recordId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Dataset',
        constraint: 'Dataset_name_key',
        columns: ['name'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'DatasetRecord',
        constraint: 'DatasetRecord_datasetVersionId_contentHash_key',
        columns: ['datasetVersionId', 'contentHash'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'DatasetRecord',
        constraint: 'DatasetRecord_datasetVersionId_recordKey_key',
        columns: ['datasetVersionId', 'recordKey'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'DatasetVersion',
        constraint: 'DatasetVersion_datasetId_version_key',
        columns: ['datasetId', 'version'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ModelVersion',
        constraint: 'ModelVersion_name_version_key',
        columns: ['name', 'version'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'PullRequest',
        constraint: 'PullRequest_repositoryId_number_key',
        columns: ['repositoryId', 'number'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Repository',
        constraint: 'Repository_projectId_githubId_key',
        columns: ['projectId', 'githubId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Requirement',
        constraint: 'Requirement_projectId_key_key',
        columns: ['projectId', 'key'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'RequirementVersion',
        constraint: 'RequirementVersion_requirementId_version_key',
        columns: ['requirementId', 'version'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'TrainingRun',
        constraint: 'TrainingRun_externalRunId_key',
        columns: ['externalRunId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'User',
        constraint: 'User_email_key',
        columns: ['email'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AnalysisRun',
        index: 'AnalysisRun_modelVersionId_idx_d3fe73a2',
        columns: ['modelVersionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AnalysisRun',
        index: 'AnalysisRun_pullRequestId_headSha_idx_ebc9572d',
        columns: ['pullRequestId', 'headSha'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AnalysisRun',
        index: 'AnalysisRun_pullRequestId_idx_e5e971dd',
        columns: ['pullRequestId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BenchmarkResult',
        index: 'BenchmarkResult_benchmarkRunId_idx_2b021079',
        columns: ['benchmarkRunId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BenchmarkResult',
        index: 'BenchmarkResult_recordId_idx_6f7ec67b',
        columns: ['recordId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BenchmarkRun',
        index: 'BenchmarkRun_datasetVersionId_idx_aad52451',
        columns: ['datasetVersionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BenchmarkRun',
        index: 'BenchmarkRun_modelVersionId_datasetVersionId_idx_332c78a0',
        columns: ['modelVersionId', 'datasetVersionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BenchmarkRun',
        index: 'BenchmarkRun_modelVersionId_idx_d3fe73a2',
        columns: ['modelVersionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DatasetRecord',
        index: 'DatasetRecord_datasetVersionId_idx_aad52451',
        columns: ['datasetVersionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DatasetRecord',
        index: 'DatasetRecord_datasetVersionId_pairId_idx_eba307b8',
        columns: ['datasetVersionId', 'pairId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DatasetRecord',
        index: 'DatasetRecord_datasetVersionId_split_familyId_idx_5636090e',
        columns: ['datasetVersionId', 'split', 'familyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DatasetRecord',
        index: 'DatasetRecord_feedbackId_idx_1ce420e7',
        columns: ['feedbackId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'DatasetVersion',
        index: 'DatasetVersion_datasetId_idx_086b843b',
        columns: ['datasetId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Evidence',
        index: 'Evidence_findingId_idx_813b79f2',
        columns: ['findingId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Feedback',
        index: 'Feedback_authorId_idx_e47547ed',
        columns: ['authorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Feedback',
        index: 'Feedback_findingId_idx_813b79f2',
        columns: ['findingId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Finding',
        index: 'Finding_analysisRunId_idx_62128f58',
        columns: ['analysisRunId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Finding',
        index: 'Finding_requirementVersionId_idx_6d89a42b',
        columns: ['requirementVersionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ModelVersion',
        index: 'ModelVersion_trainingRunId_idx_1afea9a9',
        columns: ['trainingRunId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Project',
        index: 'Project_ownerId_idx_e2d0c1ef',
        columns: ['ownerId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PullRequest',
        index: 'PullRequest_repositoryId_idx_dce7a8ba',
        columns: ['repositoryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Repository',
        index: 'Repository_projectId_idx_a96e4d92',
        columns: ['projectId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Requirement',
        index: 'Requirement_projectId_idx_a96e4d92',
        columns: ['projectId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'RequirementVersion',
        index: 'RequirementVersion_requirementId_idx_fb134ad7',
        columns: ['requirementId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'TrainingRun',
        index: 'TrainingRun_datasetVersionId_idx_aad52451',
        columns: ['datasetVersionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'VerificationResult',
        index: 'VerificationResult_recordId_idx_6f7ec67b',
        columns: ['recordId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AnalysisRun',
        foreignKey: {
          name: 'AnalysisRun_modelVersionId_fkey',
          columns: ['modelVersionId'],
          references: { schema: 'public', table: 'ModelVersion', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AnalysisRun',
        foreignKey: {
          name: 'AnalysisRun_pullRequestId_fkey',
          columns: ['pullRequestId'],
          references: { schema: 'public', table: 'PullRequest', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'BenchmarkResult',
        foreignKey: {
          name: 'BenchmarkResult_benchmarkRunId_fkey',
          columns: ['benchmarkRunId'],
          references: { schema: 'public', table: 'BenchmarkRun', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'BenchmarkResult',
        foreignKey: {
          name: 'BenchmarkResult_recordId_fkey',
          columns: ['recordId'],
          references: { schema: 'public', table: 'DatasetRecord', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'BenchmarkRun',
        foreignKey: {
          name: 'BenchmarkRun_datasetVersionId_fkey',
          columns: ['datasetVersionId'],
          references: { schema: 'public', table: 'DatasetVersion', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'BenchmarkRun',
        foreignKey: {
          name: 'BenchmarkRun_modelVersionId_fkey',
          columns: ['modelVersionId'],
          references: { schema: 'public', table: 'ModelVersion', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DatasetRecord',
        foreignKey: {
          name: 'DatasetRecord_datasetVersionId_fkey',
          columns: ['datasetVersionId'],
          references: { schema: 'public', table: 'DatasetVersion', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DatasetRecord',
        foreignKey: {
          name: 'DatasetRecord_feedbackId_fkey',
          columns: ['feedbackId'],
          references: { schema: 'public', table: 'Feedback', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'DatasetVersion',
        foreignKey: {
          name: 'DatasetVersion_datasetId_fkey',
          columns: ['datasetId'],
          references: { schema: 'public', table: 'Dataset', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Evidence',
        foreignKey: {
          name: 'Evidence_findingId_fkey',
          columns: ['findingId'],
          references: { schema: 'public', table: 'Finding', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Feedback',
        foreignKey: {
          name: 'Feedback_authorId_fkey',
          columns: ['authorId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Feedback',
        foreignKey: {
          name: 'Feedback_findingId_fkey',
          columns: ['findingId'],
          references: { schema: 'public', table: 'Finding', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Finding',
        foreignKey: {
          name: 'Finding_analysisRunId_fkey',
          columns: ['analysisRunId'],
          references: { schema: 'public', table: 'AnalysisRun', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Finding',
        foreignKey: {
          name: 'Finding_requirementVersionId_fkey',
          columns: ['requirementVersionId'],
          references: { schema: 'public', table: 'RequirementVersion', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ModelVersion',
        foreignKey: {
          name: 'ModelVersion_trainingRunId_fkey',
          columns: ['trainingRunId'],
          references: { schema: 'public', table: 'TrainingRun', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Project',
        foreignKey: {
          name: 'Project_ownerId_fkey',
          columns: ['ownerId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PullRequest',
        foreignKey: {
          name: 'PullRequest_repositoryId_fkey',
          columns: ['repositoryId'],
          references: { schema: 'public', table: 'Repository', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Repository',
        foreignKey: {
          name: 'Repository_projectId_fkey',
          columns: ['projectId'],
          references: { schema: 'public', table: 'Project', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Requirement',
        foreignKey: {
          name: 'Requirement_projectId_fkey',
          columns: ['projectId'],
          references: { schema: 'public', table: 'Project', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'RequirementVersion',
        foreignKey: {
          name: 'RequirementVersion_requirementId_fkey',
          columns: ['requirementId'],
          references: { schema: 'public', table: 'Requirement', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'TrainingRun',
        foreignKey: {
          name: 'TrainingRun_datasetVersionId_fkey',
          columns: ['datasetVersionId'],
          references: { schema: 'public', table: 'DatasetVersion', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'VerificationResult',
        foreignKey: {
          name: 'VerificationResult_recordId_fkey',
          columns: ['recordId'],
          references: { schema: 'public', table: 'DatasetRecord', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
