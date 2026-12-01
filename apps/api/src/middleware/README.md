# middleware/

Code that runs on requests before or after the routes.

| File           | What it does                                                                                    |
| -------------- | ----------------------------------------------------------------------------------------------- |
| `errors.ts`    | `HttpError` (a message that is safe to show) and `errorHandler`, the last `app.use` in `app.ts` |
| `rateLimit.ts` | `createRateLimiter(limitPerMinute)`: a one-minute window that answers in the standard envelope  |

## Error mapping

| Thrown                          | Response                                |
| ------------------------------- | --------------------------------------- |
| `ZodError`                      | 400, validation messages joined by `; ` |
| `HttpError`                     | its own status and message              |
| body-parser (bad JSON, too big) | 400 or 413, generic text                |
| anything else                   | 500 "Something went wrong"              |

Only the error message is logged for unexpected errors. Stacks and bodies can contain secrets or post text.

## Rate limits in use

| Where                        | Per minute |
| ---------------------------- | ---------- |
| All `/api` routes (`app.ts`) | 120        |
| `/api/drafts/*`              | 30         |
| `POST /api/drafts/generate`  | 10         |

`trust proxy 1` in `app.ts` makes these count the real client IP behind Render's proxy.
