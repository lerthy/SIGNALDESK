# supabase/

The database: SQL migrations and synthetic seed data. These are applied **by hand** in the Supabase SQL editor.

| File                                                          | What it does                                                          |
| ------------------------------------------------------------- | --------------------------------------------------------------------- |
| `migrations/20261127221027_create_discussions_and_drafts.sql` | Creates `discussions` and `drafts`, the `updated_at` trigger, and RLS |
| `migrations/20261128092143_use_groq_as_ai_provider.sql`       | Changes the `ai_provider` check from `openai` to `groq`               |
| `seed.sql`                                                    | 18 fictional demo discussions (idempotent: `on conflict do nothing`)  |
| `config.toml`                                                 | Supabase CLI settings                                                 |

Run migrations in filename order, then the seed.

## Tables

**`discussions`**: synthetic demo posts only. Columns: `id`, `source`, `content`, `tags text[]`, `published_at`, `is_synthetic` (default true), `created_at`.

**`drafts`**: reviewed reply drafts. Nothing here is ever sent.

| Column                     | Notes                                                |
| -------------------------- | ---------------------------------------------------- |
| `discussion_id`            | Nullable, `on delete set null`. Null for live posts  |
| `source_url`               | Created in the first migration, not used by any code |
| `draft_text`               | 1 to 2000 characters                                 |
| `tone`                     | `friendly`, `professional` or `empathetic`           |
| `status`                   | `draft` (default), `reviewed` or `dismissed`         |
| `ai_provider`              | `groq` or `template`                                 |
| `created_at`, `updated_at` | A trigger sets `updated_at` on every update          |

## Security model

- Row-level security is **on, with no policies**, and `anon` and `authenticated` are revoked. Nobody can read or write through the public Data API.
- Only the Express API can access the data, using the secret key (which bypasses RLS). That key lives only in `apps/api/.env` and in Render.
- The trigger function sets `search_path = ''`, which stops it resolving objects from an unexpected schema.

## The seed data

Entirely fictional. Rows 1 to 14 are general education questions. **Rows 15 to 18 are sensitive on purpose** (bereavement, pregnancy, illness, job loss): they show the safety gate blocking a draft.

## Changing the schema

Add a new timestamped file in `migrations/`. Never edit a migration that has already been applied. Then update the repository's `COLUMNS` and row type, and the Zod schema if the API shape changes.
