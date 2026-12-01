# apps/api: the backend

Express 5 + TypeScript. Deployed to Render. Everything the browser can do goes through here.

## Run it

```bash
npm run dev:api     # from the repo root: tsx watch on :3001, reads apps/api/.env
npm test -w @signaldesk/api
npm run build -w @signaldesk/api   # tsc -> dist/
npm start -w @signaldesk/api       # node dist/server.js (what Render runs)
```

Copy `.env.example` to `apps/api/.env` and fill in the Supabase values. Groq and Bluesky are optional.

## Layout

```
src/
├── server.ts        entry: env -> real dependencies -> app.listen
├── app.ts           createApp(): middleware order and routers
├── config/          validated env + the Supabase client
├── middleware/      error envelope, rate limiter
├── routes/          HTTP only
├── schemas/         Zod input/output definitions
├── services/        the rules (search, safety gate, draft flow)
├── providers/       Groq, template fallback, Bluesky
├── repositories/    the only code that talks to Supabase
├── types/           shapes shared between layers
└── testing/         in-memory fakes for tests
```

Layers call downward only: routes -> services -> repositories -> database.

## Rules for changing this code

- Add no route that sends anything anywhere.
- Every input is parsed by a Zod schema before use. Every response is `{ data, error }`.
- Only `repositories/` imports Supabase. Only `config/supabase.ts` creates the client.
- Log error messages only, never request bodies, post text or stacks.
- A new risky rule gets a test, and the test must fail when the code is broken.

Start with [docs/code-guide.md](../../docs/code-guide.md) for the full walk-through.
