# Architecture

```
Browser (React, Netlify)
   │  fetch  ── JSON ──►  Express API (Render)  ──►  Supabase Postgres
   │                          │
   │                          └──►  Groq API (reply text)
```

The browser never talks to Supabase or Groq. Only the API holds their keys.

## Backend layers (`apps/api/src`)

| Layer        | Folder          | Job                                                              | Talks to the database? |
| ------------ | --------------- | ---------------------------------------------------------------- | ---------------------- |
| Routes       | `routes/`       | Parse the request with Zod, call a service, shape the response   | No                     |
| Services     | `services/`     | Rules: keyword matching, sensitivity gate, draft generation      | No                     |
| Providers    | `providers/ai/` | Groq and the template fallback behind one `AiProvider` interface | No                     |
| Repositories | `repositories/` | The only code that uses `supabase-js`                            | Yes                    |
| Middleware   | `middleware/`   | Error handling, rate limiting                                    | No                     |

`createApp({ env, discussions, drafts, ai })` receives its dependencies as arguments (dependency injection). `server.ts` builds the real ones; tests pass in-memory fakes from `testing/fakes.ts`. That is why the API tests run in milliseconds without a database or network.

Cross-cutting setup in `app.ts`: Helmet headers, CORS limited to `FRONTEND_ORIGIN`, a 50 kb JSON body limit, `trust proxy = 1` (Render sits in front, so rate limits see real client IPs), and three rate limits (120/min on `/api`, 30/min on `/api/drafts`, 10/min on `/generate`).

## Request lifecycle: "Generate a reply"

1. The user picks a tone and clicks **Generate** in `DraftEditor.tsx`. The component sets `loading`.
2. `lib/api.ts` `request()` sends `POST /api/drafts/generate` with `{ discussionId, tone }`.
3. Express runs, in order: Helmet, CORS, the JSON parser, the global and drafts rate limiters, the `/generate` limiter.
4. `routes/drafts.ts` validates the body with `generateRequestSchema` (a bad UUID or tone becomes a 400 here).
5. `discussions.findDemoById` loads the discussion from Supabase (404 if missing).
6. `generateDraft` runs `assertDraftEligible`. A sensitive discussion throws a 422 and nothing else happens.
7. The Groq provider sends the discussion text, wrapped in `<<<DISCUSSION` markers, with a strict JSON schema. The reply is parsed and validated with `modelDraftSchema`. On a timeout (15 s), an error or invalid output, the template provider answers and `aiProvider` is `"template"`.
8. The route responds `{ data: { suggestedReply, approach, aiProvider, safetyWarning }, error: null }`.
9. The component stores the suggestion, shows the editable text and the provider label. **Nothing is saved yet.**
10. **Save draft** sends `POST /api/drafts`. The server checks eligibility again, so the gate cannot be skipped by calling the API directly.

Errors take one path: a thrown `HttpError`, `ZodError` or body-parser error reaches `middleware/errors.ts`, which returns `{ data: null, error: { message } }`. Unknown errors become a generic 500 with no internals.

## Frontend (`apps/web/src`)

- `features/` holds one folder per area (search, discussions, drafts, overview). `components/` holds shared pieces. `lib/` holds the API client and helpers.
- Async work uses explicit state unions (`idle | loading | error | success`) instead of several booleans, so impossible combinations cannot be represented.
- Searches use an `AbortController`, so a slow old response can never overwrite a newer one.
- Discussions and About stay mounted (hidden) so search results and selection survive navigation. Overview and Drafts mount fresh and refetch each visit, so counts are current.
- Recent searches are kept in `localStorage`. They never leave the browser.

## Data model (`supabase/migrations`)

- `discussions`: synthetic demo posts (`source`, `content`, `tags`, `published_at`, `is_synthetic`).
- `drafts`: `draft_text`, `tone`, `status` (`draft | reviewed | dismissed`), `ai_provider` (`groq | template`), a nullable foreign key to the discussion, timestamps maintained by a trigger.
- Row Level Security is on with no policies, and `anon`/`authenticated` privileges are revoked. Even a leaked public key could read nothing. The API uses the secret key, which bypasses RLS by design.
