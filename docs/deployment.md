# Deployment

Status: **deployed.** Web: https://signaldeskdemo.netlify.app. API: https://signaldesk-api-fxco.onrender.com. A check is ticked only after it was run; unticked ones are still open.

```
Netlify (web)  ──►  Render (api)  ──►  Supabase (db)
                         └──────────►  Groq
```

Deploy the API first, because the web build needs its URL, and the API needs the web URL for CORS.

## 1. Database (Supabase)

Already created. In the SQL editor, confirm both migrations in `supabase/migrations/` and `supabase/seed.sql` have been run. Check: `GET /api/stats` later reports `discussions: 18`.

## 2. API on Render

Create a **Web Service** from the GitHub repo.

| Setting        | Value                                                      |
| -------------- | ---------------------------------------------------------- |
| Branch         | `main`                                                     |
| Root directory | _(repo root, so workspaces install)_                       |
| Build command  | `npm ci --include=dev && npm run build -w @signaldesk/api` |
| Start command  | `npm start -w @signaldesk/api`                             |
| Health check   | `/api/health`                                              |
| Node version   | `22` (env var `NODE_VERSION=22`)                           |

Environment variables (set in the Render dashboard, never in git):

| Variable               | Value                                                       |
| ---------------------- | ----------------------------------------------------------- |
| `SUPABASE_URL`         | the project URL                                             |
| `SUPABASE_SECRET_KEY`  | the secret key (not the publishable key)                    |
| `GROQ_API_KEY`         | optional; empty means template fallback                     |
| `GROQ_MODEL`           | required if the key is set, e.g. `openai/gpt-oss-20b`       |
| `FRONTEND_ORIGIN`      | the Netlify URL, no trailing slash                          |
| `BLUESKY_IDENTIFIER`   | optional: the Bluesky handle, e.g. `you.bsky.social`        |
| `BLUESKY_APP_PASSWORD` | optional: an app password, set together with the identifier |
| `NODE_ENV`             | `production`                                                |

Render sets `PORT` itself. Confirm `server.ts` listens on `process.env.PORT` and on `0.0.0.0` before the first deploy.

The free plan sleeps after inactivity, so the first request can take about a minute. Open `/api/health` a few minutes before the demo.

## 3. Web on Netlify

| Setting           | Value                                                   |
| ----------------- | ------------------------------------------------------- |
| Base directory    | _(repo root)_                                           |
| Build command     | `npm ci && npm run build -w @signaldesk/web`            |
| Publish directory | `apps/web/dist`                                         |
| Env var           | `VITE_API_BASE_URL` = the Render URL, no trailing slash |

`VITE_*` values are embedded in the public JavaScript. Put only the API URL there.

## 4. Connect them

After both exist, set `FRONTEND_ORIGIN` on Render to the exact Netlify origin and redeploy the API. A mismatch shows as a CORS error in the browser console.

## 5. Verify on the live URLs

Tick only what you ran:

- [x] `GET <render>/api/health` returns `{"data":{"status":"ok"},"error":null}`
- [x] `GET <render>/api/stats` shows `discussions: 18`
- [ ] The Netlify site loads and search for `term life` returns results
- [ ] A sensitive discussion shows as blocked
- [ ] Generate returns a reply, and `aiProvider` is `groq` (or `template` with no key)
- [ ] Save, mark reviewed, edit (status returns to draft), delete
- [ ] The browser console has no CORS errors
- [x] The Postman collection passes against the Render URL: `npx newman run docs/postman/SignalDesk.postman_collection.json --env-var baseUrl=<render>`
- [x] No key or secret appears in the page source or the network responses

## Keeping the free API awake

**Problem.** Render's free plan stops a service after about 15 minutes without traffic. The next request then waits 50 seconds or more while it restarts. A reviewer opening the app after a quiet hour would see a spinner or a "could not reach the API" error and could think the project is broken.

**Fix.** An UptimeRobot HTTP(s) monitor requests `https://signaldesk-api-fxco.onrender.com/api/health` every 5 minutes. That counts as traffic, so the service stays warm. It also emails if the health check fails, so an outage is noticed before a user does.

**Why this endpoint.** `/api/health` touches no database and no AI call, so a ping costs nothing and uses no Groq quota. It is far below the rate limit of 120 requests per minute.

**Trade-offs.**

- It is a workaround for a free plan, not a real fix. A paid instance (no sleep) is the proper answer for production.
- The free plan has a monthly instance-hour allowance. One always-on service should fit, but check the Render dashboard, because limits can change.
- A restart or redeploy still causes one slow first request.
- `/api/health` only proves the process is up. It does not prove Supabase or Groq are reachable. A deeper health check would be the next step.

**Check.** The monitor shows "Up" in UptimeRobot, and Render's service logs show a request to `/api/health` every few minutes.

## Troubleshooting

| Symptom                               | Likely cause                                                                                |
| ------------------------------------- | ------------------------------------------------------------------------------------------- |
| CORS error in the browser             | `FRONTEND_ORIGIN` differs from the Netlify origin (check `https`, no trailing slash)        |
| Every request is 429 from one client  | `trust proxy` missing; it is set to 1 in `app.ts`                                           |
| Page loads but requests hit localhost | `VITE_API_BASE_URL` was not set at build time; set it and rebuild                           |
| API fails to boot                     | A required env var is missing; the Zod env check names it in the log                        |
| `aiProvider` is always `template`     | `GROQ_API_KEY` or `GROQ_MODEL` unset, or Groq failed                                        |
| First request takes ~50 s             | The free instance was asleep: see [Keeping the free API awake](#keeping-the-free-api-awake) |
| Netlify page 404 on refresh           | The app has no client-side routes, so this should not occur; check the publish directory    |
