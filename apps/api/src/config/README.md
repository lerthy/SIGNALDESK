# config/

Startup configuration. Nothing here handles requests.

| File          | What it does                                                                                                           |
| ------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `env.ts`      | Validates `process.env` with Zod and returns a typed `Env`. Throws a readable list of problems and never prints values |
| `supabase.ts` | Creates the Supabase client with the **secret key**, no persisted session                                              |
| `env.test.ts` | Covers defaults, empty strings, and the paired-variable rules                                                          |

## How `env.ts` behaves

- Empty strings count as "not set" (`.env` files often contain `KEY=`).
- Required: `FRONTEND_ORIGIN`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`.
- `GROQ_API_KEY` needs `GROQ_MODEL`. `BLUESKY_IDENTIFIER` needs `BLUESKY_APP_PASSWORD`. Each pair is all or nothing.
- Defaults: `PORT` 3001, `NODE_ENV` development.

## Why the secret key matters

The secret key bypasses row-level security. Only call `createSupabaseClient` on the server, and never log or return it.
