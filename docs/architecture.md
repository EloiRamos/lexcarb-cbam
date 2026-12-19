# Architecture

The React application calls a TypeScript HTTP API. The API verifies bearer claims and a live session against the configured Auth project, then applies a server-controlled subject binding. The instance is scoped to one importer account.

Postgres stores canonical JSON text and indexed identifiers in append-only streams. Database triggers reject row mutation. A fixed database function appends a domain record and its matching decision entry in one transaction. Explicit decision entries form their own stream. Auth operational events use a separate table.

The calculation layer performs the declared multiplication. Artifact generators assemble records from explicit inputs. API handlers resolve supplied predecessors from storage, and the export layer serializes and renders stored artifacts.

## Deployment profiles

![Local and hosted runtimes](architecture/deployment-profiles.svg)

The local profile joins the existing Supabase CLI network through Compose. The hosted profile uses a read-only API boundary and a restricted Auth gateway before the same accepted handlers. See [Deployment](deployment.md).
