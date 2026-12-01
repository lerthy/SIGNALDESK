# features/drafts/

Writing a reply, saving it, and reviewing it later.

| File               | What it does                                                                  |
| ------------------ | ----------------------------------------------------------------------------- |
| `DraftEditor.tsx`  | Inside a discussion: pick a tone, generate, edit, save or update, copy        |
| `DraftLibrary.tsx` | The Drafts page: loads all drafts, filter chips with counts                   |
| `DraftCard.tsx`    | One saved draft: status actions, inline edit, copy, delete with confirmation  |
| `labels.ts`        | Display text for tones, statuses and providers, and `MAX_DRAFT_LENGTH` (2000) |
| `*.test.tsx`       | Editor and library behaviour with a mocked API                                |

## `DraftEditor` states

- Tone: Friendly, Professional or Empathetic (radio group).
- Button text: "Generate suggestion", then "Regenerate". While waiting it says "Generating…".
- After generating it shows the **provider label** ("AI-generated with Groq" or "Template draft, not AI-generated"), the approach sentence and any safety warning.
- The tone is stored with the generated text, so saving records the tone that produced it, not the selector's current value.
- `generateError` is separate from `generated`: a failed Regenerate keeps the text you were editing.
- First save calls `POST /api/drafts` and remembers the id. After that the button says "Update draft" and calls `PATCH`.
- New generated text clears the saved id, so it becomes a new draft.
- A note under the editor: "SignalDesk never posts anything."

## `DraftLibrary` and `DraftCard`

- `DraftLibrary` fetches on mount and aborts on unmount. `changeDrafts` updates the local list after each action, so there is no refetch.
- Filters: All, Draft, Reviewed, Dismissed, each with a count (`aria-pressed`).
- `DraftCard` actions: **Mark reviewed**, **Dismiss**, **Reopen** (all `PATCH status`), **Edit** (`PATCH draftText`) and **Delete** (with a confirm step).
- Its `run()` helper sets busy, clears the error, runs the action, and turns a failure into a user message.
- Live-post drafts show "Reply to a live post. The post itself is never stored." instead of the source text.
