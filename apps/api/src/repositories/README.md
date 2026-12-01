# repositories/

The only code that talks to Supabase. Each repository is an interface plus a factory that takes the client.

| File                        | Interface and methods                                           |
| --------------------------- | --------------------------------------------------------------- |
| `discussions.repository.ts` | `DiscussionRepository`: `listDemo`, `findDemoById`, `countDemo` |
| `drafts.repository.ts`      | `DraftRepository`: `list`, `create`, `update`, `remove`         |

## Conventions

- Rows use `snake_case`. A `toDiscussion` or `toDraft` function converts to the `camelCase` API shape, so the database naming stops here.
- The Supabase client has no generated types, so each file declares the row interface it selects (`DiscussionRow`, `DraftRow`).
- Discussion queries always filter `is_synthetic = true`: live posts do not live in the database.
- `drafts.list` joins the source discussion in one query (`discussions(source, content)`), ordered newest first.
- `update` and `remove` return `null` or `false` when the id does not exist, and the route turns that into a 404.
- A database error becomes a plain `Error` with a short message. The error handler hides it from the client.

## Known limits (`shortcut:` comments)

- `listDemo` loads all ~18 demo rows and the service filters in memory. Move filtering into SQL if the dataset grows.

## Testing

Routes are tested with the in-memory fakes in `../testing/fakes.ts`. There is no test that hits a real database.
