# Decisions

Each entry: what was chosen, what was rejected, and the cost.

## Product and safety

**No send, ever.** There is no route that posts anywhere. A human copies an approved draft. _Cost:_ an extra manual step, which is the point.

**Keyword matching, not AI scoring.** "Why it matched" lists the matched terms. An AI score would be an opaque judgement about people's posts and invites profiling. _Cost:_ misses synonyms.

**Sensitive discussions are blocked on the server.** Regex categories for bereavement, pregnancy, health, financial distress and family circumstances. One shared `assertDraftEligible` guards both generate and save, so a direct API call cannot bypass the UI. _Cost:_ patterns over-block and miss paraphrases (`shortcut:` comment in `sensitivity.ts`). Over-blocking is the safe direction. A curly apostrophe ("can’t afford") was a real bug found in review and is now covered by a test.

**Synthetic demo data only; live posts are never stored.** Avoids storing other people's words. Demo data is labelled in the UI. _Cost:_ the demo cannot show real conversations.

**Bluesky search uses a login, and live posts are never stored.** `searchPosts` on `public.api.bsky.app` returned 403 for unauthenticated calls, so the API logs in with an **app password** (revocable, not the account password) kept only in Render's environment. Without it, `source=bluesky` returns 503 and the app runs on demo data. The provider keeps only text, date, hashtags and a public link: author names and avatars are dropped, because SignalDesk looks at topics, never people. Results go through the same keyword matching and sensitivity labels as demo data.

Because live posts are not stored, generate and save take the post **text** from the browser instead of an id. The server runs the safety gate on that text both times, and the text is never saved; the draft is stored with no discussion. _Cost:_ the server cannot prove the text is the real post, but the output is only a draft a human reads, and a caller can only weaken the gate for themselves. _Other cost:_ one shared Bluesky account and a session cached in memory (`shortcut:` comment), fine for one Render instance.

## Stack

**npm workspaces monorepo.** One install, one CI, shared lint and TypeScript config. _Rejected:_ two repos, which double the CI and PR overhead.

**TypeScript pinned to 6.0.3.** `typescript-eslint` requires TypeScript below 6.1, and TypeScript 7 is incompatible. _Revisit:_ when typescript-eslint supports it.

**Express 5 with an app factory and injected dependencies.** `createApp({ env, discussions, drafts, ai })` lets tests use in-memory fakes with no database or network. _Rejected:_ importing a global Supabase client in routes, which forces mocking modules.

**Zod for every boundary.** Environment variables, request bodies, query strings and model output all go through Zod, and the same schema is reused as the Groq JSON schema, so the contract has one source.

**Supabase accessed only through the backend.** The secret key lives on Render. RLS is enabled with no policies and `anon`/`authenticated` are revoked, so a leaked public key reads nothing. _Rejected:_ calling Supabase from the browser with policies, which moves security into SQL that is harder to test.

**Migrations applied by hand in the SQL editor.** Fast for a take-home. The files in `supabase/migrations` stay the record. _Cost:_ no automated migration step in CI.

## AI

**Groq instead of OpenAI.** Changed mid-project by the owner. Groq's `openai/gpt-oss-20b` supports strict `json_schema` output and answered in about a second in a live check. The model is an environment variable (`GROQ_MODEL`), so it can change without code.

**Template fallback.** With no key, or on any Groq error, timeout (15 s, no retries) or invalid output, a deterministic template reply is returned and labelled `template`. The app always works, and the UI never pretends a template was AI.

**Prompt-injection defence.** Discussion text is wrapped in `<<<DISCUSSION` markers and any such marker inside the text is stripped. Output must pass `modelDraftSchema`. Even if the model were tricked, the output is only text a human reviews. _Cost:_ not a complete defence, which is why nothing is auto-sent.

**Known weakness:** with `gpt-oss-20b` the friendly and empathetic tones read similarly. A larger `GROQ_MODEL` may help.

## Frontend

**State machines, not boolean flags.** `idle | loading | error | success` makes impossible states unrepresentable.

**`AbortController` on search.** A stale response cannot overwrite a newer one.

**A failed Regenerate keeps the edited text.** Loading and error state are separate from the text being edited. Found in review.

**Editing a draft withdraws "Reviewed".** `PATCH` with new text and no explicit status resets to `draft`, enforced on the server.

## Workflow

**Feature branches → `dev` → `main`, merge commits.** CI (lint, Prettier, tests, build, `npm audit`) must pass before a merge. The owner runs git; the AI assistant never commits.

**UptimeRobot pings `/api/health` every 5 minutes.** Render's free plan sleeps the API after about 15 idle minutes, and the 50 s cold start made the app look broken to a first-time visitor. A free external monitor keeps it warm and emails on failure. _Rejected:_ a paid instance (cost for a demo) and a self-hosted Uptime Kuma (one more thing to run and keep alive). _Cost:_ a workaround, and a shallow check that does not test the database. Details in [deployment.md](deployment.md#keeping-the-free-api-awake).

**Rate limits and a 50 kb body limit** protect a public demo API and the Groq quota.
