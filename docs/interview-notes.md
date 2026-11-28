# Interview notes

## The pitch (30 seconds)

SignalDesk helps an insurance-education team find public discussions where a helpful, accurate answer would be welcome. It shows why each one matched, drafts a reply in a chosen tone, and lets a person edit, save and review it. It never sends anything, it blocks sensitive personal situations, and it does not score or profile anyone.

## Demo script (under 5 minutes)

1. **Overview** (15 s): counts, and the "Demo data" label. _Say:_ everything here is synthetic.
2. **Search** `term life` (30 s): results, "why it matched" on each. _Say:_ keyword overlap, not an AI score.
3. **Blocked discussion** (30 s): open a sensitive one. _Say:_ blocked in the UI and refused by the API (422), so it cannot be bypassed.
4. **Generate** (45 s): pick a tone, generate, show the provider label (Groq or template).
5. **Edit and save** (30 s): change a sentence, save.
6. **Drafts library** (45 s): mark reviewed, edit it (it returns to draft), dismiss another, delete one.
7. **Architecture** (60 s): browser → Express → Supabase/Groq, layers, keys only on the server, CI on every PR.
8. **Close** (15 s): what is next (Bluesky with credentials, classifier for sensitivity).

## Questions to be ready for

**Walk me through clicking Generate.** See "Request lifecycle" in [architecture.md](architecture.md): component → `request()` → rate limiters → Zod → repository → eligibility gate → Groq with fallback → envelope → state.

**Where is validation?** At every boundary with Zod: env, body, query, params, and model output.

**What if Groq is down or returns junk?** A 15 s timeout, no retries, output validated by `modelDraftSchema`, then the labelled template fallback. The user always gets a reply and an honest label.

**How do you stop it replying to someone grieving?** A server-side check on generate and save. Patterns over-block on purpose. The honest limit: regex misses paraphrases, so a reviewed classifier would be the next step.

**Why not call Supabase from the browser?** Keys and rules stay on the server. RLS is on with no policies, so the public key can read nothing.

**Why dependency injection?** `createApp` takes the repositories and AI provider, so tests use in-memory fakes. 72 API tests run without a network.

**How do you know the tests are real?** For key fixes I broke the code and watched the new test fail (for example removing the status reset on edit).

**What would you do with more time?** Bluesky through authenticated search, a reviewed sensitivity classifier, authentication and per-user drafts, a database-side count for stats, a keyboard and screen-reader pass.

**Prompt injection?** Discussion text is delimited and the delimiter stripped, the output is schema-validated, and the output is only ever text a human reviews. Not a full defence, and I say so.

**You deployed on a free tier. What went wrong and what did you do?** Two things. The Render build failed because `NODE_ENV=production` made `npm ci` skip the TypeScript dev dependencies, which I fixed with `--include=dev`. And the free API sleeps after about 15 minutes with a 50 s cold start, so I added an UptimeRobot monitor on `/api/health` every 5 minutes. It also emails me on failure. I can name the limits: it's a workaround, and the check doesn't prove the database is reachable.

**DevOps angle.** CI with lint, format, test, build and audit on every PR; least-privilege workflow permissions; secrets only in Render; health check; `trust proxy` for correct rate limiting behind Render.

## Known limits (say these before they are found)

- **Bluesky needs a login.** Anonymous search returns 403, so it uses one shared app password and one cached session; without it the app is demo-only.
- **Sensitivity is keyword-based.** It over-blocks and misses paraphrases.
- **Friendly and empathetic tones are similar** with `gpt-oss-20b`.
- **No authentication.** One shared workspace. Fine for a demo, not for production.
- **No keyboard or screen-reader audit** has been done.
- **An unsaved reply is dropped** when another discussion is selected.
- **Editing a draft deleted elsewhere** shows "Draft not found".
- **Stats count by loading all drafts.** Fine for a demo (`shortcut:` comment in `stats.ts`).
- **Groq free-tier limits** were not verified.
- **Render's free plan sleeps**, so the first request can be slow.
- **Not yet deployed** as of this writing. See [deployment.md](deployment.md).

## Numbers (re-run before quoting)

`npm test` → 72 API tests and 42 web tests at the time of writing. Postman: 21 requests, 41 assertions.
