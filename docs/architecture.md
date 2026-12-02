# Architecture

## The system at a glance

![SignalDesk architecture](images/architecture-diagram.png)

**How to read it.** Shapes follow the key in the top-left: a circle is the front end, a rounded box is a service, a diamond is an outside API. Solid arrows carry requests and data, dashed orange arrows are dependencies (hosting, the template fallback, CI), dotted green arrows are people and monitoring. The red notes explain each part.

The three rules that shape everything:

1. **The browser only talks to the API.** It holds no secrets and never calls Supabase, Groq or Bluesky.
2. **The safety gate lives on the server**, before generating and again before saving, so it cannot be skipped by calling the API directly.
3. **Nothing is ever sent.** No send endpoint exists anywhere.

## The user journey as a flow chart

![SignalDesk flow chart](images/flow-diagram.png)

It follows one reviewer from search to a managed draft. The two decisions that matter most are **Draft allowed?** (the safety gate) and **Groq answered valid and in time?** (otherwise a clearly labelled template reply is used, so the app always works).

<details>
<summary>Editable version (Mermaid, renders on GitHub)</summary>

```mermaid
flowchart TD
  A([Reviewer opens SignalDesk]) --> B[Search: keywords or #hashtags, Demo data or Bluesky]
  B --> C{Input valid? Zod}
  C -- no --> C2[400 with a clear message] --> B
  C -- yes --> D{Which source?}
  D -- Demo data --> E[Read synthetic discussions from Supabase]
  D -- Bluesky optional --> F[Search live public posts, held in memory, never stored]
  E --> G[Match every keyword, explain why, label Draft allowed or blocked]
  F --> G
  G --> H[Reviewer opens a discussion]
  H --> I{Draft allowed? safety gate}
  I -- no --> I2[Blocked: reason shown, no draft can be created] --> Z1([stop])
  I -- yes --> J[Choose a tone, Generate]
  J --> K{Groq answered valid and in time?}
  K -- yes --> L[Reply labelled AI-generated with Groq]
  K -- no --> M[Labelled template reply]
  L --> N[Reviewer edits the reply]
  M --> N
  N --> O[Save draft: the server checks the safety gate again]
  O --> P{What does the reviewer decide?}
  P --> Q[Mark reviewed]
  P --> R[Dismiss]
  P --> S[Edit the text: back to Draft]
  P --> T[Delete]
  Q --> U([Copy it and use it yourself: nothing is ever sent])
  R --> U
  S --> U
  T --> U
```

</details>

## One request at a time: the sequence diagram

![SignalDesk sequence diagram](images/sequence-diagram.png)

Three phases, each with the real endpoints: **A** search (`GET /api/discussions`), **B** generate (`POST /api/drafts/generate`), **C** save and review (`POST /api/drafts`, `PATCH /api/drafts/:id`). Solid arrows are requests, dashed arrows are replies, and a loop on the API is work it does itself (validation, the safety gate, matching).

<details>
<summary>Editable version (Mermaid, renders on GitHub)</summary>

```mermaid
sequenceDiagram
  autonumber
  actor U as Reviewer
  participant W as React app (Netlify)
  participant A as Express API (Render)
  participant D as Supabase (PostgreSQL)
  participant G as Groq
  rect rgb(245,247,250)
  Note over U,G: A. Search
  U->>W: keywords, Search
  W->>A: GET /api/discussions?query=...
  A->>A: rate limit, Zod validates
  A->>D: list synthetic discussions
  D-->>A: rows
  A->>A: keyword match, safety label
  A-->>W: { data: results, error: null }
  W-->>U: results with "why it matched"
  end
  rect rgb(245,247,250)
  Note over U,G: B. Generate
  U->>W: pick a tone, Generate
  W->>A: POST /api/drafts/generate
  A->>D: find the discussion
  D-->>A: discussion
  A->>A: safety gate (blocked: 422 + reason)
  A->>G: ask for a reply (strict JSON schema)
  G-->>A: reply JSON, validated with Zod
  Note right of A: if Groq fails: labelled template reply
  A-->>W: { suggestedReply, approach, aiProvider }
  W-->>U: reply shown, nothing saved yet
  end
  rect rgb(245,247,250)
  Note over U,G: C. Save and review
  U->>W: edit, Save draft
  W->>A: POST /api/drafts
  A->>A: Zod, safety gate again
  A->>D: insert draft (status: draft)
  D-->>A: row
  A-->>W: 201 { data: draft }
  U->>W: Reviewed / Dismiss / Edit
  W->>A: PATCH /api/drafts/:id
  A->>D: update (new text resets status to Draft)
  D-->>W: updated draft
  end
```

</details>

_The diagrams are drawn from `docs/diagrams/`: edit the files in `src/` and run `npm install && npm run build` there to regenerate the PNGs._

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
