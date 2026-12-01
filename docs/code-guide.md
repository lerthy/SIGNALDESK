# SignalDesk code guide

Read this to understand the whole codebase in one sitting. It is written for a DevOps engineer who knows servers, pipelines and HTTP, and is newer to React and Express. Every directory under `apps/` and `supabase/` also has its own `README.md` with the details for that folder.

Related docs: [architecture.md](architecture.md) (diagrams), [api.md](api.md) (endpoints), [decisions.md](decisions.md) (why), [deployment.md](deployment.md) (hosting).

## 1. What the product does

A person searches public discussions about general insurance, sees **why** each one matched, generates a reply in a chosen tone, edits it, saves it as a draft, then marks it reviewed or dismissed. **A human always decides. Nothing is ever sent.**

Six rules hold everywhere in the code. They are repeated in `CLAUDE.md`.

| #   | Rule                               | Where it is enforced                                                         |
| --- | ---------------------------------- | ---------------------------------------------------------------------------- |
| 1   | Nothing is sent                    | No send route exists. `routes/drafts.ts` only stores text                    |
| 2   | Sensitive topics never get a draft | `services/sensitivity.ts`, called by generate **and** save                   |
| 3   | No profiling                       | "Why it matched" is keyword overlap (`services/search.ts`), no scores        |
| 4   | Live posts are never stored        | `providers/bluesky`, in memory only; `drafts.discussion_id` is null for them |
| 5   | Demo data is labelled synthetic    | `isSynthetic` flag, shown as "Synthetic" in the UI                           |
| 6   | Secrets stay on the server         | `config/env.ts`, Render env vars; the browser only gets `VITE_*`             |

## 2. The repository map

```
SIGNALDESK/
├── apps/
│   ├── api/            Express 5 backend (TypeScript, runs on Render)
│   │   └── src/        config, middleware, routes, schemas, services, providers, repositories, types, testing
│   └── web/            React 19 frontend (Vite, Tailwind v4, runs on Netlify)
│       └── src/        app, components, features, lib, types, test
├── supabase/           SQL migrations and synthetic seed data (applied by hand)
├── docs/               these guides, Postman collection, diagram sources
├── .github/workflows/  CI: lint, Prettier, test, build, audit
├── render.yaml         Render Blueprint for the API
├── netlify.toml        Netlify build settings for the web app
└── package.json        npm workspaces root
```

It is an **npm workspaces monorepo**: one `npm ci` at the root installs both apps. `npm run build`, `npm test` and `npm run lint` at the root run across them. TypeScript is pinned to 6.0.3 because `typescript-eslint` does not support 6.1 yet.

## 3. Big picture

```
 Browser (React)  ──HTTPS/JSON──▶  Express API  ──▶  Supabase (Postgres)
   Netlify                           Render     ├──▶  Groq (AI reply)
                                                └──▶  Bluesky (live posts, optional)
```

- The browser **only** talks to the API. It never sees the database, Groq or Bluesky.
- The API holds every secret. The Supabase **secret key** bypasses row-level security, so it must never reach the browser.
- Groq and Bluesky are optional. Without a Groq key, a labelled template reply is used. Without a Bluesky login, only demo data is searchable.

## 4. The backend, layer by layer

Layers call downward only: **routes → services → repositories → database**. Providers (Groq, template, Bluesky) sit beside the services.

| Layer           | Folder               | Job                                                    | May do I/O?    |
| --------------- | -------------------- | ------------------------------------------------------ | -------------- |
| Entry           | `server.ts`          | Read env, build real dependencies, start listening     | Yes            |
| App factory     | `app.ts`             | Wire middleware and routers from the dependencies      | No             |
| Routes          | `routes/`            | HTTP only: parse input with Zod, call a service, reply | No             |
| Schemas         | `schemas/`           | Zod definitions for every input and the model output   | No             |
| Services        | `services/`          | The rules: search, safety gate, draft orchestration    | No             |
| Providers       | `providers/`         | Outside services: Groq, template, Bluesky              | Yes (network)  |
| Repositories    | `repositories/`      | The **only** code that talks to Supabase               | Yes (database) |
| Middleware      | `middleware/`        | Error shape and rate limits                            | No             |
| Config          | `config/`            | Validated environment and the Supabase client          | No             |
| Types / testing | `types/`, `testing/` | Shared shapes, in-memory fakes for tests               | No             |

### 4.1 Dependency injection, in one idea

`createApp({ env, discussions, drafts, ai, live })` does not create its own database or AI client. It **receives** them as arguments.

- `server.ts` passes the real ones (Supabase, Groq, Bluesky).
- Tests pass fakes from `testing/fakes.ts`, so a route test runs in milliseconds with no network.

If you know Terraform modules or Helm values, it is the same instinct: the thing is configured from outside.

### 4.2 Startup (`server.ts`)

1. `loadEnv()` validates `process.env` with Zod. If anything is missing it stops with a readable list and **never prints values**.
2. It builds the Groq provider only if both `GROQ_API_KEY` and `GROQ_MODEL` exist, and the Bluesky provider only if both Bluesky variables exist. Otherwise the value is `null`.
3. It creates the Supabase client and the two repositories.
4. It calls `createApp(...)` and listens on `0.0.0.0:PORT` (Render needs both).

### 4.3 What `createApp` wires, in order

Order matters in Express: a request passes through each `app.use` from top to bottom.

1. `trust proxy 1`: Render adds one proxy, so the rate limiter sees the real client IP.
2. `helmet()`: secure response headers.
3. `cors({ origin: FRONTEND_ORIGIN })`: browsers may call only from the frontend origin. No trailing slash.
4. `express.json({ limit: '50kb' })`: parses JSON bodies and rejects large ones.
5. Global rate limit on `/api`: 120 requests per minute per client.
6. Routers: `/api/health`, `/api/discussions`, `/api/drafts`, `/api/stats`.
7. A 404 handler, then `errorHandler` last. Express treats a four-argument function as the error handler.

### 4.4 Every response has the same envelope

```json
{ "data": { "...": "..." }, "error": null }
{ "data": null, "error": { "message": "Draft not found" } }
```

`middleware/errors.ts` turns failures into this shape:

| Thrown                                  | Becomes                                                                        |
| --------------------------------------- | ------------------------------------------------------------------------------ |
| `ZodError` (bad input)                  | 400 with the joined validation messages                                        |
| `HttpError(status, message)`            | That status, that message (safe to show)                                       |
| body-parser error (bad JSON, too large) | 400 or 413 with a generic message                                              |
| anything else                           | 500 "Something went wrong"; only the message is logged, never stacks or bodies |

Express 5 forwards errors from `async` handlers automatically, so route code just `throw`s.

### 4.5 Endpoints

| Method and path             | Limit    | What it does                                                           |
| --------------------------- | -------- | ---------------------------------------------------------------------- |
| `GET /api/health`           | global   | `{status:"ok"}`. UptimeRobot pings it every 5 minutes                  |
| `GET /api/discussions`      | global   | Search. Query `query` (2-100 chars) and `source` (`demo` or `bluesky`) |
| `GET /api/stats`            | global   | Counts for the Overview page                                           |
| `POST /api/drafts/generate` | 10 / min | Safety check, then AI or template reply. Saves nothing                 |
| `GET /api/drafts`           | 30 / min | List drafts, newest first, with their source discussion                |
| `POST /api/drafts`          | 30 / min | Save a draft (runs the safety check again)                             |
| `PATCH /api/drafts/:id`     | 30 / min | Edit text and/or change status                                         |
| `DELETE /api/drafts/:id`    | 30 / min | Delete a draft                                                         |

Full examples are in [api.md](api.md) and `docs/postman/`.

## 5. Follow one request: "search, generate, save"

### A. Search (`GET /api/discussions?query=term+life&source=demo`)

1. **Route** (`routes/discussions.ts`) parses `query` and `source` with `searchQuerySchema`. Bad input becomes a 400.
2. If `source` is `bluesky` and no provider is configured, it throws a 503.
3. It gets a list of discussions: from `live.search(query)` (Bluesky, in memory) or `repo.listDemo()` (Supabase).
4. **Service** `searchDiscussions` (`services/search.ts`) does the matching:
   - `parseQueryTerms`: lowercase, split on spaces and commas, strip leading `#`, drop terms under 2 chars.
   - `explainMatch`: **every** term must appear in the text or tags, otherwise "term life" would match any "life" post. It builds the "Keyword match: the text mentions ..." sentence.
   - `checkDraftEligibility` labels each result as allowed or blocked.
   - Results are sorted newest first. Nothing is ranked by anything about the author.
5. Response: each item is a `Discussion` plus `matchExplanation`, `draftEligible`, `ineligibleReason`.

### B. Generate (`POST /api/drafts/generate`)

1. Body is `{discussionId, tone}` for a demo post, or `{content, tone}` for a live post. A Zod union accepts either.
2. `loadSource` finds the demo discussion (404 if missing) or wraps the live text. Live text is limited to 2000 chars.
3. `generateDraft` (`services/draft.service.ts`):
   1. `assertDraftEligible` runs **first**. A sensitive post throws a 422 and never reaches any provider.
   2. No AI configured: return the template reply, `aiProvider: "template"`.
   3. Otherwise call Groq. If Groq throws or times out (15 s), log the message only and return a template reply with the warning "The AI provider was unavailable, so this is a template draft."
4. Nothing is saved yet.

### C. Save and review (`POST /api/drafts`, then `PATCH`)

1. `POST` re-runs `assertDraftEligible` on the source. This is why calling the save route directly cannot skip the gate.
2. The repository inserts the row. For a live post `discussion_id` is null and the post text is **not** stored.
3. `PATCH /:id` changes the text and/or status. If the text changes and no status is sent, the status resets to `draft`, because new wording has not been reviewed.
4. Statuses are `draft`, `reviewed`, `dismissed`. "Reopen" is just `PATCH status: draft`.

## 6. The AI layer

| File                                | Role                                                                                      |
| ----------------------------------- | ----------------------------------------------------------------------------------------- |
| `providers/ai/groq.provider.ts`     | Calls Groq with `temperature 0.4`, a 15 s timeout, no retries, and a strict JSON schema   |
| `providers/ai/prompt.ts`            | The system prompt, the three tone descriptions, and the data fence                        |
| `providers/ai/template.provider.ts` | Deterministic fallback reply per tone, built from the discussion tags                     |
| `schemas/draft.schema.ts`           | `modelDraftSchema`: the shape the model must return, also sent to Groq as the JSON schema |

Defences, in order:

1. **Safety gate** before any call (section 7).
2. **Prompt rules** forbid personal advice, product claims, sales language and fake experience.
3. **Data fence**: the post is wrapped in `<<<DISCUSSION ... DISCUSSION>>>`, and those markers are stripped from the post so it cannot close the block early. The prompt says the text is untrusted data.
4. **Strict JSON schema** plus Zod validation of the reply (`parseModelDraft`). Empty, non-JSON or wrong-shape output throws, which triggers the template fallback.
5. **Honest labels**: the UI says "AI-generated with Groq" or "Template draft, not AI-generated".

## 7. The sensitivity gate (`services/sensitivity.ts`)

Five categories of regular expressions: bereavement, pregnancy, health, financial distress, family circumstances. `checkDraftEligibility(text)` returns `{eligible, reason}`. If any pattern matches, the reason names the categories and SignalDesk does not draft.

Known limit, marked with a `shortcut:` comment: patterns over-block on purpose (the safe direction) and miss paraphrases. A reviewed classifier would be the upgrade. Never weaken a pattern to make a test pass.

## 8. Data and persistence

Two tables in `supabase/migrations/`:

- `discussions`: synthetic demo posts only (id, source, content, tags, published_at, `is_synthetic`).
- `drafts`: `discussion_id` (nullable, `on delete set null`), `draft_text` (1-2000 chars), `tone`, `status`, `ai_provider` (`groq` or `template`), timestamps. A trigger keeps `updated_at` current.

Security model: **row-level security is on with no policies, and `anon` and `authenticated` roles are revoked.** Only the Express backend, using the secret key, can read or write. The seed file has 18 fictional discussions; the last four are sensitive on purpose to demonstrate the gate.

Notes you may be asked about:

- The second migration changed the `ai_provider` check from `openai` to `groq` when the provider changed. The table was empty, so no data rewrite was needed.
- `drafts.source_url` exists from the first migration but no code uses it, because live posts are never stored.
- Migrations are applied by hand in the Supabase SQL editor.

## 9. The frontend

React 19 with Vite and Tailwind v4. There is no router and no state library.

### 9.1 How the screen is assembled

`main.tsx` mounts `<App />`. `App` keeps one piece of state, the current view (`overview`, `discussions`, `drafts`, `about`), and renders `Sidebar` plus the active view.

- **Overview and Drafts** are mounted only when selected, so they load fresh data each time.
- **Discussions stays mounted** and is only hidden when you leave. Otherwise switching tabs would erase your results and any unsaved reply.
- Clicking a recent search on the Overview calls `openSearch`, which gives `DiscussionsView` a new `key`, so it remounts and runs that query once.

### 9.2 Feature folders

| Folder                 | Contents                                                                                            |
| ---------------------- | --------------------------------------------------------------------------------------------------- |
| `features/search`      | `SearchBar` (input, source switch, example chips, validation) and `useDiscussionSearch` (hook)      |
| `features/discussions` | `DiscussionsView` (the page), `DiscussionList`, `DiscussionDetail`, `EligibilityLabel`              |
| `features/drafts`      | `DraftEditor` (tone, generate, edit, save), `DraftLibrary` (list and filter), `DraftCard`, `labels` |
| `features/overview`    | `OverviewView`: stats and recent searches                                                           |
| `components`           | Shared: `Sidebar`, `StateMessage`, `CopyButton`                                                     |
| `lib`                  | `api.ts` (every network call), `format.ts`, `recentSearches.ts`                                     |
| `types`                | Frontend copies of the API shapes                                                                   |

### 9.3 The API client (`lib/api.ts`)

One private `request()` function does all `fetch` calls. It:

- prefixes `VITE_API_BASE_URL` (empty in tests, the Render URL in production);
- throws an `ApiError` with a user-ready message for network failure, non-JSON replies or `{error}` replies;
- is wrapped by small functions: `searchDiscussions`, `generateDraft`, `saveDraft`, `listDrafts`, `updateDraft`, `deleteDraft`, `getStats`.

`userMessage(err, fallback)` shows our own messages and a generic fallback for anything else, so internals never reach the user.

### 9.4 Patterns worth knowing

- **Discriminated-union state.** Loading is modelled as `{status:'idle'|'loading'|'error'|'success'}`, so the compiler forces each case to be handled. Used in search, the library and the overview.
- **Cancelling stale requests.** `useDiscussionSearch` keeps an `AbortController`. A new search aborts the old one, so a slow answer cannot overwrite fresh results.
- **Live posts.** `DiscussionDetail` passes `{discussionId}` for synthetic posts and `{content}` for live ones, so live text goes through the gate but is never stored.
- **Keyed editor.** `DraftEditor` has `key={discussion.id}`, so selecting another discussion discards a half-edited reply instead of carrying it over.
- **Failed regenerate keeps your text.** `generateError` is separate from `generated`.
- **Save then update.** The first save calls `POST`; after that the button says "Update draft" and calls `PATCH`.
- **Accessibility.** Radio groups use `fieldset` and `legend`, errors use `role="alert"`, colour is never the only signal (labels say "Draft allowed" or "Draft blocked"), and the loading pulse uses `motion-safe`.
- **Recent searches** live in `localStorage`, in this browser only, with every storage call wrapped in `try/catch`.
- **Design tokens** (`index.css`): a dark theme defined once in Tailwind's `@theme` (canvas, surface, accent teal, amber, danger) with Newsreader for discussion text and Schibsted Grotesk for the interface.

## 10. Testing

About 100 tests, run with `npm test`.

| Area      | Tool                           | What is covered                                                                                               |
| --------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| API       | Vitest + Supertest             | Every route, validation errors, the gate on generate and save, body errors (400, 413), proxy trust, fallbacks |
| Providers | Vitest with a fake `fetch`     | Groq parsing, prompt fence, template, Bluesky login retry and mapping                                         |
| Web       | Vitest + React Testing Library | Search flow, editor states, library actions, overview                                                         |

Tests use fakes, not a real database or network: `apps/api/src/testing/fakes.ts` on the API side and `apps/web/src/test/mockApi.ts` (replaces `fetch`) on the web side. Both are small enough to read in a minute.

## 11. Build, CI and deployment

- **CI** (`.github/workflows/ci.yml`) on PRs and pushes to `dev` and `main`: `npm ci`, lint, Prettier check, tests, build, `npm audit --omit=dev --audit-level=high`. Least-privilege token, and a newer push cancels an older run.
- **API on Render** (`render.yaml`): build `npm ci --include=dev && npm run build -w @signaldesk/api` (devDependencies are needed for `tsc` even though `NODE_ENV=production`), start `npm start -w @signaldesk/api`, health check `/api/health`. Secrets are `sync: false`, so they are typed into the dashboard and never in git.
- **Web on Netlify** (`netlify.toml`): `npm ci && npm run build -w @signaldesk/web`, publish `apps/web/dist`. Set `VITE_API_BASE_URL` in the dashboard.
- **Keep-alive**: Render's free tier sleeps. UptimeRobot pings `/api/health` every 5 minutes. See [deployment.md](deployment.md).
- **Git flow**: `feat/*` into `dev`, `dev` into `main`, merge commits.

### Environment variables

| Variable                                     | Where | Required | Meaning                                                |
| -------------------------------------------- | ----- | -------- | ------------------------------------------------------ |
| `FRONTEND_ORIGIN`                            | API   | yes      | Exact Netlify origin, no trailing slash (CORS)         |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY`        | API   | yes      | Database access, server only                           |
| `GROQ_API_KEY`, `GROQ_MODEL`                 | API   | no, both | Enable AI replies (default model `openai/gpt-oss-20b`) |
| `BLUESKY_IDENTIFIER`, `BLUESKY_APP_PASSWORD` | API   | no, both | Enable live search; use an app password                |
| `PORT`, `NODE_ENV`                           | API   | no       | Defaults 3001, development                             |
| `VITE_API_BASE_URL`                          | Web   | prod     | API address; public by design                          |

## 12. Where to look when you want to change something

| I want to...                 | Start here                                                                        |
| ---------------------------- | --------------------------------------------------------------------------------- |
| Add a sensitive category     | `apps/api/src/services/sensitivity.ts` and its test                               |
| Change how matching works    | `apps/api/src/services/search.ts`                                                 |
| Change the AI rules or tones | `apps/api/src/providers/ai/prompt.ts`                                             |
| Add an endpoint              | schema in `schemas/`, route in `routes/`, mount in `app.ts`, test                 |
| Add a column                 | new file in `supabase/migrations/`, then the repository `COLUMNS` and row type    |
| Add a screen                 | folder under `apps/web/src/features/`, then a view in `App.tsx` and `Sidebar.tsx` |
| Change colours               | `@theme` in `apps/web/src/index.css`                                              |

## 13. Known limits (chosen on purpose)

Each is marked with a `shortcut:` comment in the code.

- Keyword patterns for safety over-block and miss paraphrases.
- Demo search loads all ~18 rows and filters in memory.
- Stats count drafts by loading them all.
- One shared Bluesky session cached in memory (fine for one Render instance).
- The browser trusts the API response shape instead of re-validating it.
- There is no login. The demo is single-tenant, so drafts have tighter rate limits instead of per-user ownership.
