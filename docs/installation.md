# Local installation


For a self-contained application runtime, use the [local container profile](deployment.md). This guide starts the API and frontend as host processes.

Run these commands from a disposable checkout on macOS or Linux with a local Docker Engine or Docker Desktop Unix socket. Use Node.js 24.21.0 and npm 11.19.0. The CLI installer checks the Supabase 2.100.1 release archive before installing the executable in the checkout.

```sh
npm ci
sh scripts/install-local-supabase.sh
export LEXCARB_SUPABASE_CLI="$PWD/.local-tools/supabase"
node scripts/local-supabase.mjs start
node scripts/local-supabase.mjs migrations
node scripts/local-supabase.mjs lint
node scripts/local-supabase.mjs advisors
./node_modules/.bin/tsx scripts/prepare-local-demo.ts
```

The wrapper uses the unlinked project named `lexcarb-local` and binds published database and API ports to 127.0.0.1. Use a single checkout of this project per Docker host. Account setup verifies the Docker ports and the local Auth endpoint before creating the bound and unbound synthetic accounts. It writes ignored `.env.local` and `.local-users.private.json` files with owner-only permissions. Existing credentials and application records are preserved on rerun. Read the bound account from the latter file privately and keep both files out of version control.

Start the API and frontend in separate terminals.

```sh
npm run api
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Visit http://127.0.0.1:5173 and follow the [synthetic workflow](demo.md). Check the API and dev proxy with the unauthenticated health route.

```sh
curl -fsS http://127.0.0.1:3456/api/health
curl -fsS http://127.0.0.1:5173/api/health
npm run typecheck:app
npm run typecheck
npm run test
npm run test:recovery
VITE_API_BASE_URL=http://127.0.0.1:3456/api npm run build
```

To test the production build, stop the dev frontend and run `npm run preview -- --host 127.0.0.1 --port 5173 --strictPort` with the API still running.

To reconstruct a disposable local database, run `node scripts/local-supabase.mjs reset`. This replaces its local data with a fresh migration run. Move the previous `.env.local` aside before rerunning account setup because the bound user's UUID may change. To shut down the stack, stop the API and frontend and run `node scripts/local-supabase.mjs stop`.

The [Verify workflow](../.github/workflows/verify.yml) runs on GitHub-hosted Linux. To reproduce it, start from a clean checkout, install the pinned toolchain, and use the same commands in the workflow. It runs both dependency audits and generates an SBOM. The stack is reset before account preparation. Apply the reset only to the disposable local project, and run the recovery tests once on that freshly prepared stack. The suite uses synthetic accounts and records and changes their session state.

Install the Playwright Chromium shell with `npx playwright install chromium --only-shell`. On Linux, add `--with-deps` to install the system libraries. With the API and dev frontend running, execute `node tests/integration/recovery/browser-export.mjs` after the recovery tests, then `node tests/e2e/local-journey.mjs`. Restart the frontend in preview mode and repeat the journey against the production build.

When distributing a production browser build, include the [project licence](../LICENSE) and [third-party notices](../THIRD_PARTY_NOTICES.md) with the generated assets. Follow the [distribution and hosted source guide](licensing.md) for Corresponding Source and hosted releases.
