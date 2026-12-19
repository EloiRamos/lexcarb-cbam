# LEXCARB: a deterministic CBAM reporting workflow, delivered with AI coding agents under owner gates

*Elói Ramos. Status at 19 December 2026. "Private evidence" means the owner's hashed gate reports, available on request. File paths refer to the public [LEXCARB repository](https://github.com/EloiRamos/lexcarb-cbam).*

**My role.** I defined the requirements, acceptance criteria, scope, cost limit and every release decision. AI coding agents wrote, tested and operated the system under written commissions. Separate AI agents reviewed it. Changes I approved afterwards are recorded as retrospective ratification.

## 1. Business Problem

An importer reporting under the EU Carbon Border Adjustment Mechanism (CBAM) must later answer one audit question: which declared values produced this filed figure, and who approved exactly this filing? Overwritten spreadsheet cells make it hard to answer. I ran no field research, so this is a design scenario, not measured market practice. LEXCARB is a portfolio project with synthetic data. It has no customers, measured business outcome, compliance status or regulatory approval.

## 2. Operational Context

- **Actors.** The importer's operator declares activity quantities, emission factors, units and their source. A reviewer signs off one exact filing. The importer remains responsible for source data and factor choice.
- **Sequence.** Import XLSX or CSV → emissions data record → calculation (operands and result kept) → declaration → filing → human sign-off → audit evidence package → paired export (JSON, CSV, XLSX, PDF and ZIP).
- **Corrections.** Records are append-only. A correction is a new record linked to the one it replaces. Both stay exportable.
- **Operating limits.** One importer per instance, free hosting tiers and one owner as operator.
- **Boundary.** LEXCARB prepares and evidences the records. The importer submits to the EU registry outside it.

## 3. Discovery

The requirements are owner-defined from the regulation's reporting duty and the audit question above, not from stakeholder interviews. A real engagement would need discovery of data quality, approval roles and registry procedures. One derivation shows the method:

| Step | Artifact |
|---|---|
| Audit question | Who approved exactly this filing, and from which stored records? |
| Requirement | Export only with a recorded human sign-off for the exact filing selected |
| Contract | `docs/specification.md`: package generation requires a stored sign-off whose target is the selected filing. The package hash binds its filing, run, sources and governance records. |
| Acceptance | In the hosted seeding journey, package generation returned 400 before sign-off, then 200 after the decision, authorization and override were recorded (private evidence). |

## 4. Architecture

```
Declared activity ─► Calculation ─► Declaration ─► Filing ─► Audit evidence package
                                                     │
                              human sign-off ────────┴──► paired export + ZIP
```

A React frontend calls a Node.js API. For every protected request, the API verifies the user's identity with Supabase Auth, then confirms in a separate database lookup that the exact session is live. It writes domain records to PostgreSQL through append-only streams (`docs/architecture.md`). The domain code contains no AI and makes no network calls.

## 5. Trade-offs

- **Byte-stable exports instead of a "generated at" time.** The first audit found PDFs differed on every run. Pinning creation date and file ID to the stored record makes hashes comparable.
- **A live session lookup instead of trusting the token.** Revoked sessions are refused at once. The cost is one database read per request, and the API fails closed if the lookup is unavailable.
- **Keep the Auth issuer check instead of loosening it.** In Docker, the token issuer `127.0.0.1` points to the container itself. The API shares the web container's network namespace and nginx relays loopback to the Supabase gateway. The authentication code stayed byte-identical.
- **A read-only cloud demo instead of public writes.** Visitors cannot create domain records. Their sign-ins and refused requests do create authentication and audit records.
- **Bounded waits instead of guaranteed audit rows.** Sign-out and hosted refusals wait up to 3 seconds for the audit step (`src/app/App.tsx`, `src/api/hosted.ts`), then proceed. Access control never depends on the audit, and a gap is possible.

## 6. Deployment

One codebase ships two profiles. The **local edition** runs the full workflow in Docker Compose, joined to the pinned Supabase CLI stack. The **cloud demo** puts a default-deny Vercel function in front of the API: protected `GET` routes, export verification and an audit event of at most 2 KB (`src/api/hosted.ts`). Every other write to the application API returns 405. A separate Auth gateway allows only password sign-in, refresh and current-session sign-out (`src/api/hostedAuth.ts`). The browser never receives a Supabase key. Access protection remains on.

**The defect tests could not see.** On the real host, Vercel appended the rewrite's named parameter to the query string. The gateway's exact-query check then refused every sign-in, and by-ID reads returned 404. CI never runs Vercel's router. A Claude Code agent found this on the first protected deployment and changed only `vercel.json`. I ratified the fix retrospectively, and a separate AI-agent review accepted it.

## 7. Evidence

| Result | Source | Status |
|---|---|---|
| First audit: **REVISE**, four major findings, including tests that missed removed controls | TASK04 audit, Claude Opus 5.5 (private evidence) | Historical |
| 991 tests; **18 of 18** prescribed control removals detected; 52 of 52 live session checks across 29 routes; identical PDF digests across 10 processes, 5 time zones and 2 locales | TASK05A recheck, PASS (private evidence) | Pre-transition baseline, inherited |
| 1,099 Vitest tests, both typechecks, build and container job | GitHub Actions run 50424703961 on snapshot commit `c2b436e` (run before publication) | Current candidate |
| Hosted: 38 refusals and two interface sign-outs, each with exactly one audit row | TASK06B hosted acceptance (private evidence) | Supported by TASK06C. Not owner acceptance. |
| 17 mutations of the audit changes all detected | TASK06C review (private evidence) | Rerun by a separate AI agent |
| Nine mutations of sign-out scope, Auth gateway and hosted boundary all detected | TASK05C advance review (private evidence) | Self-reviewed by the deploying agent |
| Hosted: 18 denied requests added exactly 18 audit rows; rate limit refused from request 121; write routes 405 | TASK05B.2 completion (private evidence) | Inherited |
| Hosted: access denial, separate sessions at protocol level and byte-identical paired ZIPs | TASK05C/D review (private evidence) | Independently reproduced by a separate AI agent |
| Second review: **REVISE** on Storage, account state, availability and wording. The owner accepted three documented exceptions, two with conditions. | TASK05C/D review, decisions D-03 to D-05 (private evidence) | Decided. Storage is rechecked before publication. |
| Latest targeted review: **REVISE**. Both audit-ordering defects closed. Four evidence and wording items remained. | TASK06C review (private evidence) | Addressed in TASK06D, partly by owner disposition. Verification pending. |
| Hosted: cold password sign-in usable 2.9 seconds after submit, after 31 idle minutes | TASK06D (private evidence) | One measurement, awaiting verification |

All reviews were **AI-agent reviews**, not human or third-party certification. Storage answers a signed-in listing with an empty list instead of refusing it. The project holds no buckets and creating one is refused. That is an accepted exception, not a pass.

## 8. Handover

- **Watch:** README links the video.
- **Reproduce locally, once the repository is public:** README *Quick start*: `npm ci`, `npm run local:up`, then follow `docs/demo.md`. Success is a signed-off filing that exports a ZIP whose hashes verify.
- **Operate:** `docs/deployment.md` covers status, stop, restart, reset, backup and restore, quota monitoring, audit-row growth and protection rollback. The owner holds these duties. No customer handover has taken place.
- **Two datasets in the cloud demo:** view-only fixtures, which return 404 by their displayed ID, and the exportable chain `FO-SYNTHETIC-hosted-demo-1` with `AEP-SYNTHETIC-hosted-demo-1` (`docs/demo.md`).

**Limits.** Executable arithmetic covers declared multiplication. No official EU reference data. The free services pause when idle. Not production-hardened.
