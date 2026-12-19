<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/identity/lexcarb-identity-v1.0/lexcarb-wordmark-white.svg">
  <img src="assets/identity/lexcarb-identity-v1.0/lexcarb-wordmark.svg" width="184" alt="LEXCARB">
</picture>

# Deterministic CBAM Reporting & Filing Infrastructure

[![Verify](https://github.com/EloiRamos/lexcarb-cbam/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/EloiRamos/lexcarb-cbam/actions/workflows/verify.yml)
![AGPL-3.0-only and v0.9.0](docs/assets/release-badges.svg)

LEXCARB turns declared activity data and emissions factors into traceable calculations, filing outputs and audit evidence for the Carbon Border Adjustment Mechanism. Each artifact retains its stored lineage. Paired export requires a human sign-off for the exact filing.

[Product demonstration](#product-demonstration) · [Screenshots](#application-screenshots) · [Architecture](#system-architecture) · [Quick start](#quick-start)

[![LEXCARB Export workspace with the selected synthetic filing, audit package row and package formats](docs/assets/screenshots/workspace.webp)](docs/assets/screenshots/workspace.webp)

*The Export workspace running locally with a synthetic reporting period.*

## Product demonstration

<a href="https://youtu.be/o8CiLseIHJo"><img src="docs/assets/demo-thumbnail.webp" width="620" alt="Watch the LEXCARB walkthrough on YouTube: thumbnail featuring the real calculation interface and its arithmetic trace"></a>

**2 min 22 sec · Local execution · Synthetic data.** The walkthrough follows a spreadsheet import, an explicit emissions calculation, a filing-specific human sign-off and export of the stored artifacts. [Watch the walkthrough on YouTube](https://youtu.be/o8CiLseIHJo).

## Product overview

LEXCARB is designed for an importer preparing the records behind a CBAM filing. Operators declare quantities, factors, units and provenance. The calculation records the operands and result. The declaration, filing output and audit evidence package bind those values to explicit stored predecessors. A correction creates a linked record and preserves its history.

The importer remains responsible for source data, the chosen factors, sign-off and submission. Version 0.9.0 supports one configured importer per instance. The [release scope](#release-scope-and-limitations) describes the supported paths and pending coverage.

## Engineering evidence

| Verified check | Pre-transition baseline (historical) |
| --- | ---: |
| Vitest suite | 991 tests |
| Prescribed regression mutations detected | 18 of 18 |
| Protected API routes exercised | 29 |
| Append-only database streams | 9 |
| Combined export formats | 4 |
| PDF reproducibility time zones | 4 |
| GitHub-hosted CI for the accepted baseline | Passing |

These figures were measured on the accepted baseline before the licensing transition and the two deployment profiles. They are kept as historical evidence. The current candidate passes 1,099 Vitest tests, both typechecks, the production build and the container job in the [GitHub Actions verification workflow](https://github.com/EloiRamos/lexcarb-cbam/actions/workflows/verify.yml). The mutation figure covers the prescribed set of critical controls. The database total includes the separate Auth-event stream. Combined exports cover JSON, CSV, XLSX and PDF. The paired ZIP package is a separate download. See the [verification workflow](.github/workflows/verify.yml) for the automated checks. A targeted AI-agent review passed the baseline before the licensing transition. Later AI-agent reviews covered the deployment profiles. These are reviews by separate AI agents, not human or third-party certification. See the [case study](docs/case-study.md) for the delivery decisions.

## Application screenshots

Open an image at full size to inspect the synthetic records and references.

<details>
<summary><strong>Capture and calculate</strong> — Import, Emissions Data Records, Calculation</summary>

**Import** shows the local confirmation of a synthetic XLSX batch.

[![Import screen showing an XLSX batch confirmation with five mapped fields and ephemeral storage](docs/assets/screenshots/data-import.webp)](docs/assets/screenshots/data-import.webp)

**Emissions Data Records** shows the declared quantity, factor, units and source.

[![Emissions Data Records screen with the synthetic record selected and its declared quantity, factor and provenance visible](docs/assets/screenshots/emissions-records.webp)](docs/assets/screenshots/emissions-records.webp)

**Calculation** shows the recorded operands and the result of the declared multiplication.

[![Calculation detail showing 125 tonnes multiplied by 1.28 tonnes of carbon dioxide per tonne for a result of 160 tonnes](docs/assets/screenshots/calculation.webp)](docs/assets/screenshots/calculation.webp)

</details>

<details>
<summary><strong>Record decisions and assemble evidence</strong> — Governance, Filing, Audit Package</summary>

**Governance** shows the recorded sign-off tied to the selected filing.

[![Governance Recorder showing an importer sign-off and the exact synthetic filing it targets](docs/assets/screenshots/governance.webp)](docs/assets/screenshots/governance.webp)

**Filing** shows the reporting period, stored references and integrity hash.

[![Filing screen showing the synthetic filing output, its reporting period, predecessor identifiers and integrity hash](docs/assets/screenshots/filing-output.webp)](docs/assets/screenshots/filing-output.webp)

**Audit Package** shows evidence associated with the selected filing and calculation.

[![Audit Package viewer showing the selected synthetic package and its linked filing, calculation and governance records](docs/assets/screenshots/audit-package.webp)](docs/assets/screenshots/audit-package.webp)

</details>

<details>
<summary><strong>Review on mobile</strong></summary>

<a href="docs/assets/screenshots/mobile-view.webp"><img src="docs/assets/screenshots/mobile-view.webp" width="375" alt="Responsive LEXCARB workspace at a mobile viewport with the synthetic reporting context visible"></a>

</details>

## System architecture

[![Local architecture showing the React browser, TypeScript API and Supabase trust boundaries](docs/architecture/system-architecture.svg)](docs/architecture/system-architecture.svg)

- **Deterministic processing.** The engine multiplies declared values and records each arithmetic step. Generators use stored lineage and explicit identifiers, timestamps and provenance to construct artifacts and integrity hashes.
- **Append-only persistence.** PostgreSQL triggers reject updates and deletes. The append function writes a domain record and its matching system decision in one transaction. Explicit human decisions and Auth events remain separately identifiable.
- **Exact-filing sign-off.** Audit package generation checks a stored human sign-off against the selected filing ID. Paired export checks the artifact relationship, stored lineage and hashes. The browser asks the API to verify the pair before rendering combined downloads. Individual downloads render the selected browser record.
- **Reproducible outputs and infrastructure.** The PDF exporter fixes creation metadata and the file identifier. Reviewed SQL migrations and a pinned local Supabase CLI reconstruct the database on loopback. Recovery tests and targeted mutations exercise the controls.

See [Architecture](docs/architecture.md) and the [product specification](docs/specification.md) for the implementation details.

### Technology stack

| Layer | Technology |
| --- | --- |
| Browser | React 19, TypeScript, Vite 6 |
| API and storage | Node.js, TypeScript, Supabase Auth and PostgreSQL |
| Export | jsPDF, SheetJS, Papa Parse, JSON and ZIP |
| Verification | Vitest, Playwright and GitHub Actions |

## Deployment profiles

| Profile | Workflow |
| --- | --- |
| Local containers | Create records, sign off an exact filing and download the verified export. |
| [Cloud demo](https://lexcarb.vercel.app) | Sign in to view a finished synthetic chain and download its paired export. The free service may pause. |

![Local and hosted deployment profiles](docs/architecture/deployment-profiles.svg)

## Quick start

Install Docker with Compose, Node.js 24.21.0 and npm 11.19.0. Run in a disposable checkout on macOS or Linux.

```sh
npm ci
npm run local:up
```

Open [the local workspace](http://127.0.0.1:5173) and sign in with the bound account in the locally generated `.local-users.private.json`. Follow the [synthetic workflow](docs/demo.md) to create and export a signed-off filing. See the [deployment guide](docs/deployment.md) for backup, restart and reset, or [local development](docs/installation.md) for the host-process quick start.

### Local development and testing

```sh
npm run typecheck:app
npm run typecheck
npm run test
VITE_API_BASE_URL=http://127.0.0.1:3456/api npm run build
```

Run `npm run test:recovery` on a freshly prepared disposable stack. The [installation guide](docs/installation.md) also documents the development and production-preview browser journeys. For other production builds, set `VITE_API_BASE_URL` to the permitted API URL.

## Security and authorisation

The API binds access to one server-configured importer per instance. Every protected request checks the token, live Auth user and exact session membership. Sign-out ends the current session on that device. A removed or expired session, an active ban or an unavailable membership lookup causes the next protected request to be denied. Supabase service credentials remain server-side. Browser roles lack access to protected database streams and the session helper. See [Security](SECURITY.md) for private reporting.

## Release scope and limitations

This candidate runs locally in containers and as a read-only cloud demo, both with synthetic data. The cloud demo allows sign-in, viewing and paired export only: write routes and account changes are refused, and one rate limit applies per visitor address. It runs on free services that may pause after inactivity. Supabase Storage answers a bucket listing from a signed-in demo session with an empty list; the demo project holds no buckets and creating one is refused. The seeded demo fixtures are view-only and cannot be opened by their displayed ID. A separate synthetic record chain supports sign-off and paired export. See [Demo](docs/demo.md#cloud-demo-datasets). Corrections can be created through the step-by-step workflow. Full-pipeline reconstruction of corrected records is deferred. Executable arithmetic covers declared multiplication. See [Limitations](docs/limitations.md) for methodology and assumption records, official EU references, completeness, snapshot versions and incomplete-submission rules.

## Documentation

[Local installation](docs/installation.md) · [Synthetic workflow](docs/demo.md) · [Architecture](docs/architecture.md) · [Product specification](docs/specification.md) · [Limitations](docs/limitations.md) · [Security](SECURITY.md)

## Licence and attribution

Copyright (c) 2026 Elói Ramos

LEXCARB is by **Elói Ramos / Agentis Studio**. Cleared first-party material is licensed under the [GNU Affero General Public License, version 3 only](LICENSE) (`AGPL-3.0-only`). Third-party material retains its [upstream terms](THIRD_PARTY_NOTICES.md). See the [distribution and hosted source guide](docs/licensing.md) and [contribution policy](CONTRIBUTING.md).

[Separate commercial licensing](COMMERCIAL-LICENSING.md) is available through individual agreements. Contact [contact@agentisstudio.com](mailto:contact@agentisstudio.com).
