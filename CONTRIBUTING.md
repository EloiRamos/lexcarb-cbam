# Contributing

External code, documentation and asset contributions are closed while the copyright holder reviews a contribution-rights mechanism. Please keep patches, pull requests and proposed assets for later. Maintainers must leave external contributions unmerged and must avoid incorporating their content by other means until a mechanism has been approved and completed for the proposed contribution.

Use the [security policy](SECURITY.md) for vulnerability reports. Reports should describe the issue without including customer records, credentials or other sensitive material.

For authorised maintenance, follow the [local installation](docs/installation.md) workflow. Use explicitly synthetic data in tests. Run both TypeScript checks, the Vitest suite and the production build. Changes to persisted records and export bytes need reproducibility and compatibility checks.
