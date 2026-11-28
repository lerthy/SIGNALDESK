# SignalDesk: instructions for Claude Code

SignalDesk is a social-listening and reply-drafting workspace for general insurance education.
A person searches discussions, sees why each one matched, generates an AI reply in a chosen tone,
edits it, saves it as a draft, then marks it reviewed or dismissed. **A human always decides.**

## Hard rules (never break these)

1. **Nothing is sent automatically.** There is no send endpoint and no code path that posts anywhere. Do not add one.
2. **Sensitive discussions are blocked from drafting** (bereavement, pregnancy, health, financial distress, family circumstances). The gate is `apps/api/src/services/sensitivity.ts`, enforced by both `POST /api/drafts/generate` and `POST /api/drafts` through `assertDraftEligible`. Never weaken a pattern to make a test pass.
3. **No profiling.** No lead scores, no author ranking, no personal data stored. "Why it matched" is keyword overlap only, never an AI score.
4. **Live posts are never stored.** Only synthetic demo discussions live in the database.
5. **Demo data is synthetic and must never be presented as live.** The UI labels it.
6. **Never expose or commit secrets.** `SUPABASE_SECRET_KEY` and `GROQ_API_KEY` exist only in `apps/api/.env` locally and in Render's environment. `VITE_*` variables are public by design.

## Stack and layout

npm workspaces monorepo. Node 22+ (`.nvmrc`), TypeScript pinned to 6.0.3 (typescript-eslint does not support 6.1+ yet).

- `apps/api`: Express 5, Zod 4, Groq (`groq-sdk`), Supabase (`supabase-js`, server only), Vitest + Supertest. Deploys to Render.
- `apps/web`: React, Vite, Tailwind v4, Lucide, Vitest + React Testing Library. Deploys to Netlify.
- `supabase/`: SQL migrations and a synthetic `seed.sql`. Applied by hand in the Supabase SQL editor.
- `docs/`: architecture, API, decisions, deployment, interview notes, Postman collection.

Backend layers, in order: `routes/` (HTTP only) → `services/` (rules, no I/O) → `repositories/` (the only code that talks to Supabase). `createApp({env, discussions, drafts, ai})` takes its dependencies as arguments, so tests pass in-memory fakes from `src/testing/fakes.ts`.

Every API response uses the envelope `{ data, error }`. Errors go through `middleware/errors.ts` (`HttpError`, `ZodError` → 400) and never leak internals.

## Commands

```bash
npm run dev:api        # API on :3001
npm run dev:web        # web on :5173
npm test               # all workspaces
npm run lint
npx prettier --check .
npm run build
```

CI (`.github/workflows/ci.yml`) runs lint, Prettier, tests, build and `npm audit --omit=dev --audit-level=high`. Run the same before proposing a commit.

## Working agreement

- **Small milestones.** One feature per branch (`feat/*`), PR into `dev`, `dev` → `main` for releases, merge commits (no squash).
- **The user runs git.** Never commit or push. Give the commands and wait. Commit messages end with the Co-Authored-By line.
- **Never claim something works without running it.** Say what you ran and what you did not.
- **Teach as you build.** The owner is a DevOps engineer, new to React and Express. Explain the request lifecycle (browser → route → service → repository → database and back) when you add something.
- **Keep it small.** The smallest complete change. No speculative options. Mark deliberate limits with a `shortcut:` comment that names the limit and when to upgrade.
- **Tests for risky logic** (validation, the sensitivity gate, writes). Prove a new test bites by breaking the code once and watching it fail.
- Names say what a thing is. Comments explain why, not what. No dead code.

## AI provider

`GROQ_API_KEY` and `GROQ_MODEL` (default `openai/gpt-oss-20b`) are optional together. With no key, or if Groq fails, a labelled deterministic template reply is used and `aiProvider` is `"template"`. Model output is validated with Zod (`modelDraftSchema`, also sent as the strict JSON schema). Discussion text is wrapped in `<<<DISCUSSION` markers, with the markers stripped from the content, as prompt-injection defence.

## Project skills

In `.claude/skills/`: `explain-code`, `readable-code-review`, `interview-preparation`. Use them when the user asks to understand a file, review a change, or prepare for the interview.
