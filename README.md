# IntentGuard

IntentGuard is a project for reviewing pull requests against business requirements. For example, if inventory must never fall below zero, a review should identify the requirement, cite the changed code, and explain whether the change preserves that rule.

Today you can **validate a proposed review**, run the contract tests, and initialize the PostgreSQL schema. The web and docs apps are Next.js starters. The Bun backend prints a greeting and exits. Automated pull request ingestion, model inference, and an end-to-end review UI are still to come.

## Quick start

Use Node.js 24 or newer and Bun 1.4.0. Run these commands from the repository root. The tests run without PostgreSQL or model credentials.

```sh
bun install --frozen-lockfile
bun run --filter @repo/contracts test
bun run --filter @repo/contracts check-types
```

Run `bun run dev` to start [web on port 3000](http://localhost:3000) and [docs on port 3001](http://localhost:3001). Stop both with Ctrl+C. To run just one app, use `bun run --cwd apps/web dev` or `bun run --cwd apps/docs dev`.

## Architecture

Bun manages the workspaces. Turborepo runs the scripts each workspace defines.

| Workspace                                                                                                     | Responsibility                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| [packages/contracts](packages/contracts/README.md)                                                            | TypeScript types and Zod validators for reviews, evidence, datasets, benchmark predictions, and database records                             |
| [packages/database](packages/database/src/prisma/contract.prisma)                                             | Prisma 8 schema, generated contract, [PostgreSQL client](packages/database/src/prisma/db.ts), and [migrations](packages/database/migrations) |
| [apps/backend](apps/backend/index.ts)                                                                         | Bun entry point reserved for the review service                                                                                              |
| [apps/web](apps/web) and [apps/docs](apps/docs)                                                               | Next.js apps that share [UI components](packages/ui/src)                                                                                     |
| [packages/typescript-config](packages/typescript-config) and [packages/eslint-config](packages/eslint-config) | Shared compiler and lint settings                                                                                                            |

### How a review fits the data model

1. **Define the scope.** A project owns repositories and versioned requirements. An analysis input pairs requirements with code before and after a change. It can also include a diff and related code.
2. **Validate a proposed verdict.** [`validateAnalysisAgainstInput`](packages/contracts/src/validation.ts) checks the input and output together. It verifies requirement references and matches evidence quotes against the supplied source. A matching quote proves the excerpt exists. Deciding whether it violates the requirement still requires review.
3. **Record the review.** The database links an analysis run to a pull request and a model version. Each finding points to a requirement version and can carry evidence and reviewer feedback.
4. **Evaluate model versions.** The schema connects feedback to versioned dataset records and verification results. Training runs can produce model versions. IntentBench benchmark runs compare a model version against a dataset split and store per-record results.

These steps describe the data relationships. The validators run in memory and never write to the database.

| Verdict                | Required evidence                                                |
| ---------------------- | ---------------------------------------------------------------- |
| `PRESERVED`            | No findings or missing context within the supplied scope         |
| `VIOLATED`             | At least one confirmed finding backed by implementation evidence |
| `INSUFFICIENT_CONTEXT` | A specific missing detail and no confirmed findings              |

See the [contracts guide](packages/contracts/README.md) for a TypeScript example and the [review tests](packages/contracts/tests/analysis-output.test.ts) for accepted and rejected outputs.

## Local PostgreSQL setup

Create a development database named `intentguard`. The [Prisma configuration](packages/database/prisma.config.ts) targets PostgreSQL 18. Copy [`.env.example`](packages/database/.env.example) to `packages/database/.env` if the file is absent. Set `DATABASE_URL` to your local credentials and port. The example uses port `5433`.

From the repository root, confirm the connection points to your development database before running `db:init`. It creates missing schema objects and records the current contract.

```sh
bun run --cwd packages/database contract:emit
bun run db:init
cd packages/database
bun prisma migration status
```

The repository already includes the [initial migration](packages/database/migrations/app/20261217T1809_init). A database initialized from the current contract should report `Up to date`.

### Apply or author migrations

Run the following commands from `packages/database`. To bring an existing development database up to date after pulling changes, preview the route before applying it.

```sh
bun prisma db migrate --show
bun prisma db migrate
bun prisma migration status
```

To author a schema change, edit `src/prisma/contract.prisma`, then run the commands below. Replace `add-review-field` with a name describing your change.

```sh
bun run contract:emit
bun prisma migration plan --name add-review-field
bun prisma migration check
```

Review the generated operations before applying them with `bun prisma db migrate`. Commit the source schema, generated `contract.json` and `contract.d.ts`, and migration files together. Keep `.env` local.

## Repository checks

From the root, run `bun run lint`, `bun run check-types`, and `bun run build` for workspaces that define those tasks. Run the contracts tests separately with `bun run --filter @repo/contracts test`. They also compare all seven persisted enums with the Prisma schema.
