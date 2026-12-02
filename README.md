# SignalDesk

A social-listening and reply-drafting workspace for **general insurance education**.

Search public-style discussions, see **why** each one matched, generate a reply in a tone you choose, edit it, save it as a draft, then mark it reviewed or dismissed.

> **Nothing is ever sent.** SignalDesk has no send endpoint. A person reads every draft and decides what to do with it elsewhere.

- Live app: https://signaldeskdemo.netlify.app
- API health: https://signaldesk-api-fxco.onrender.com/api/health
- Demo video: _add link_

## What it does

1. **Search** a set of synthetic discussions by keyword. Each result says why it matched ("the text mentions "term", its tags include "life""). It is keyword overlap, never an AI score.
2. **Safety gate.** Discussions about bereavement, pregnancy, health, financial distress or family circumstances are shown as blocked. The API refuses to draft for them, so the rule holds even if someone calls the API directly.
3. **Generate** a reply in a friendly, professional or empathetic tone. Groq writes it; if there is no key or Groq fails, a clearly labelled template reply is used instead.
4. **Edit and save** the reply as a draft. Editing a reviewed draft sends it back to "draft".
5. **Review or dismiss** in the Drafts library, and see counts on the Overview page.

## Responsible by design

| Rule                       | How it is enforced                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------- |
| No automatic sending       | No send route exists. Drafts are text in a database.                                                    |
| No profiling or lead score | Results are matched on topic keywords only, newest first. No author data is stored.                     |
| Sensitive topics blocked   | One shared check on both the generate and save routes.                                                  |
| No live posts stored       | Only synthetic demo discussions are in the database. Live Bluesky posts live in memory for one request. |
| Demo is never "live"       | Demo data is labelled in the UI and by `isSynthetic` in the API.                                        |
| Secrets stay server-side   | The Supabase secret key and Groq key exist only on the API host. The browser never sees them.           |

**Bluesky** search is optional. Its public endpoint rejects anonymous requests (HTTP 403), so the API logs in with an app password kept only on the server (`BLUESKY_IDENTIFIER`, `BLUESKY_APP_PASSWORD`). Without them the API answers `503` for `source=bluesky` and the app runs on demo data. Live posts are shown but never stored. See [docs/decisions.md](docs/decisions.md).

## Stack

|          |                                                                            |
| -------- | -------------------------------------------------------------------------- |
| Frontend | React, TypeScript, Vite, Tailwind CSS v4, Lucide (Netlify)                 |
| Backend  | Node 22+, Express 5, Zod 4, Helmet, CORS, rate limiting (Render)           |
| Database | Supabase Postgres, reached only through the backend with the secret key    |
| AI       | Groq (`groq-sdk`) with strict JSON-schema output and a template fallback   |
| Quality  | Vitest, Supertest, React Testing Library, ESLint, Prettier, GitHub Actions |

## Run it locally

Requires Node 22+ (`nvm use` reads `.nvmrc`).

```bash
npm install
cp .env.example apps/api/.env      # fill in SUPABASE_URL and SUPABASE_SECRET_KEY
echo "VITE_API_BASE_URL=http://localhost:3001" > apps/web/.env.local
```

Create the database: in the Supabase SQL editor, run every file in `supabase/migrations/` in name order, then `supabase/seed.sql`.

```bash
npm run dev:api     # http://localhost:3001
npm run dev:web     # http://localhost:5173
```

`GROQ_API_KEY` and `GROQ_MODEL` are optional. Leave them empty to use the template fallback.

## Checks

```bash
npm run lint
npx prettier --check .
npm test
npm run build
```

GitHub Actions runs the same checks (plus `npm audit`) on every pull request into `dev` and `main`.

A Postman collection for the API is in [docs/postman](docs/postman).

## Documentation

- [Code guide](docs/code-guide.md): the whole codebase explained, with a README in every code folder
- [Architecture](docs/architecture.md): the system diagram, flow chart, sequence diagram, layers and the request lifecycle
- [API reference](docs/api.md)
- [Decisions](docs/decisions.md): what was chosen, what was rejected, and why
- [Deployment](docs/deployment.md)
- [Interview notes](docs/interview-notes.md): demo script, likely questions, known limits
- [CLAUDE.md](CLAUDE.md): working rules for AI-assisted development

## Repository layout

```
apps/api        Express API (routes → services → repositories)
apps/web        React app
supabase        migrations and synthetic seed data
docs            documentation and Postman collection
.claude/skills  project skills for Claude Code
```
