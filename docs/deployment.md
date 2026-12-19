# Deployment profiles

The local edition runs the full workflow on one machine. The cloud demo opens a finished synthetic record chain in a read-only workspace. Both profiles use the same domain logic and require a current authenticated session.

| | Local containers | Cloud demo |
| --- | --- | --- |
| App runtime | Compose web and API containers | Vercel static site and Node function |
| Database and Auth | Local Supabase CLI containers | Separate Supabase Free project |
| App address | http://127.0.0.1:5173 | https://lexcarb.vercel.app |
| Records | Append and export through the application | Read and export a prepared, signed-off pair |
| Account | Bound synthetic account configured per checkout | Shared demo account shown on the sign-in screen |
| Sign-out | Ends the current session on this device | Ends the current visitor's session |

## Local containers

Install Docker Engine or Docker Desktop with Compose, Node.js 24.21.0 and npm 11.19.0. A network connection is needed to install dependencies and build. Use a disposable checkout and keep data synthetic.

```sh
npm ci
npm run local:up
npm run local:status
```

Open [the workspace](http://127.0.0.1:5173) and sign in with the bound credentials in the ignored `.local-users.private.json` file. Follow the [synthetic workflow](demo.md) to create and export a signed-off filing. The seed dataset is available for viewing.

`local:up` installs the pinned Supabase CLI when needed, starts the disposable Supabase stack and then builds and starts the two application containers. Compose uses the existing Supabase network. An internal relay keeps the same Auth issuer for browser tokens and server verification. The API port is reachable only inside the shared application network namespace. The published frontend, database and Supabase gateway ports bind to loopback. The app images target the host architecture.

| Configuration | Purpose |
| --- | --- |
| `LEXCARB_LOCAL_PROJECT` | Select a project name. Defaults to `lexcarb-local`. Use a separate checkout for each named project. |
| Generated `.env.local` | Local Auth URL, public browser key, bound subject and API service key |
| Generated `.local-users.private.json` | Scoped synthetic credentials. Keep with the project's volumes. |
| `BUILDX_BUILDER` | Optional existing Docker builder for this application build |

The local API key is available to administrators of the Docker daemon. Treat the two generated files and the volumes as sensitive. This profile supports local evaluation and self-hosting trials. It has no production TLS, multi-host configuration or service guarantees.

### Stop, restart and reset

```sh
npm run local:down
npm run local:up
```

Stopping preserves the Supabase volumes and local account files. A restart uses the same stored records. Use a single running instance because loopback ports are fixed. If a port is already in use, stop the occupying project from its own checkout before starting another one. If account binding fails, check that the checkout and both credentials files correspond to the same Supabase volumes.

```sh
project=${LEXCARB_LOCAL_PROJECT:-lexcarb-local}
npm run local:reset -- --confirm "$project"
npm run local:up
```

Reset removes the named project's data volumes after deliberately confirming its exact name. It archives the generated configuration and credentials under the ignored `.local-tools/` directory. Back up the data first if you need it.

### Backup and restore

Run these commands from the owning checkout. The database and storage volumes and both generated files form one backup set. Stop the stack before archiving or restoring it. The commands use the already built web image as an offline archive helper.

```sh
umask 077
project=${LEXCARB_LOCAL_PROJECT:-lexcarb-local}
backup=$(mktemp -d "$PWD/.local-tools/backup.XXXXXXXX")
npm run local:down
cp .env.local .local-users.private.json "$backup/"
for volume in "supabase_db_$project" "supabase_storage_$project"; do
  test "$(docker volume inspect --format '{{ index .Labels "com.supabase.cli.project" }}' "$volume")" = "$project" || exit 1
  docker run --rm --network none --user 0:0 --entrypoint /bin/tar \
    --mount "type=volume,source=$volume,target=/data,readonly" \
    --mount "type=bind,source=$backup,target=/backup" \
    "$project-web" -cpf "/backup/$volume.tar" -C /data . || exit 1
done
```

Restore from the same directory and project name. The following example requires empty destinations. An explicit reset is required before replacing an existing set.

```sh
test ! -e .env.local && test ! -e .local-users.private.json || exit 1
for volume in "supabase_db_$project" "supabase_storage_$project"; do
  if docker volume inspect "$volume" >/dev/null 2>&1; then exit 1; fi
  test -s "$backup/$volume.tar" || exit 1
done
for volume in "supabase_db_$project" "supabase_storage_$project"; do
  docker volume create --label "com.supabase.cli.project=$project" "$volume" || exit 1
  docker run --rm --network none --user 0:0 --entrypoint /bin/tar \
    --mount "type=volume,source=$volume,target=/data" \
    --mount "type=bind,source=$backup,target=/backup,readonly" \
    "$project-web" -xpf "/backup/$volume.tar" -C /data || exit 1
done
cp "$backup/.env.local" "$backup/.local-users.private.json" .
npm run local:up
```

GitHub Actions runs the unchanged browser journey through Compose and checks that stored records, account binding and ZIP bytes survive restarting and restoring the disposable stack. See the [CI workflow and its runs](https://github.com/EloiRamos/lexcarb-cbam/actions/workflows/verify.yml).

## Cloud demo

The hosted function serves the same allowed read routes and verifies paired exports. It allows a bounded Auth-event submission. The Auth gateway allows password sign-in, session refresh and current-session sign-out. The hosted database contains synthetic data. Free services can pause. The notice on the sign-in screen shows the demo account and the source link. It does not link the video.

| Hosted variable | Role |
| --- | --- |
| `VITE_SUPABASE_URL`, `VITE_API_BASE_URL` | Same-origin site and `/api` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Inert placeholder for the browser SDK |
| `VITE_DEMO_EMAIL`, `VITE_DEMO_PASSWORD` | Visitor sign-in instructions. `VITE_DEMO_WALKTHROUGH_URL` stays unset. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Demo project and its server-only secret API key |
| `AUTHORIZED_SUBJECT_ID`, `AUTH_REQUIRED`, `CORS_ALLOWED_ORIGIN` | Bound demo subject, required Auth and same-origin application address |

Serve the hosted build and gateway on the same origin. Keep the Supabase secret in the server configuration. See the [licence and hosted source guide](licensing.md) for matching Corresponding Source.

### Hosted operations

| Topic | Behaviour and owner action |
| --- | --- |
| Audit-event growth | While the database accepts writes, every refused protected request appends one Auth-event row. The hosted function keeps the refusal response open for up to 3 seconds until that write settles. The client can receive the 401 status earlier. A failed or stalled write can leave a gap and logs a warning, and the request is still refused. On sign-out, the interface waits up to 3 seconds for the API to accept the sign-out event, then attempts local sign-out even if the event was refused, failed or timed out. The API can answer 202 although the database insert failed, so acceptance does not guarantee a stored row and a gap is possible. An event can also remain for a sign-out that did not complete. The demo Auth service also records sign-in, refresh and sign-out events. A single rate-limit rule allows 120 requests per 60 seconds per visitor address on `/api/` and `/auth/v1/`. One address can use successive windows, and many addresses can add more rows. No retention or global volume bound applies. |
| Quota monitoring | The owner checks database size, egress and function usage in the Supabase and Vercel usage pages, at least weekly while the demo is public and after any traffic spike. If the database reaches the 500 MB Free limit, inserts stop. Reads continue, and audit write failures do not block reads. |
| Protection rollback | The owner can close the demo at once by re-enabling Vercel Deployment Protection for all deployments. Then ban the demo account through Supabase administration if needed. If the server secret may have leaked, rotate it in Supabase, update the Sensitive Vercel variable and redeploy. Do not use instant rollback to a build older than the current hosted profile. |
| Storage | The demo project holds no Storage buckets or objects. A bucket listing from a signed-in demo session returns 200 with an empty list. Creating a bucket is refused. Recheck this before and after any public exposure. Keep protection on if any bucket, object or write access appears. |
| Public identifiers | The browser bundle contains the demo account, the inert placeholder key and Vercel deployment and project identifiers. They are not credentials. The Supabase server secret is never in the bundle. |
| Pause and resume | The Supabase Free project can pause after inactivity. The owner resumes it from the Supabase dashboard. |
