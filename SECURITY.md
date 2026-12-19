# Security

The security reporting scope is the limited v0.9.0 candidate. Send reports privately to contact@agentisstudio.com. Include the candidate revision, affected component and a concise description. Keep credentials and real records out of the report.

LEXCARB binds each instance to one configured importer account. Each protected API request checks the token, live Auth user and exact session membership. A recorded session expiry, logout, session deletion or active account ban denies access. A membership verification failure denies access. The health endpoint is public.

The database membership result is Boolean and available to the backend service role. Browser roles lack access to the helper and protected database streams. Keep service credentials server-side. The supplied setup uses a disposable loopback database and synthetic accounts. See [Limitations](docs/limitations.md) for scope.
