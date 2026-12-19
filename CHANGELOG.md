# Changelog

## 0.9.0

- Adds a local Compose profile and a read-only synthetic cloud demo.
- Restricts cloud Auth to sign-in, refresh and current-session sign-out.
- Changes sign-out to end only the current session on the device.
- Waits up to 3 seconds for the API to accept the sign-out event, then attempts local sign-out even if the event was refused, failed or timed out. Acceptance (HTTP 202) does not guarantee a stored row, so a gap is possible.
- Keeps a hosted 401 response open until its audit write settles, for up to 3 seconds. A failed or stalled write can leave a gap.

- Restores local development against Supabase migrations and an explicit importer account binding.
- Records domain writes and their matching decision entries together.
- Resolves stored predecessors and sign-off for audit packages and enforces the paired server export.
- Uses explicitly synthetic examples and omits the filing completeness counter.
