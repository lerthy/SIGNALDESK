# features/discussions/

The Discussions page: results on the left, the selected discussion on the right.

| File                       | What it does                                                                                                     |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `DiscussionsView.tsx`      | The page. Owns source mode, last query and the selected id. Shows idle, loading, error, empty and results states |
| `DiscussionList.tsx`       | One button per result: text preview, match explanation, source, date, "Synthetic", eligibility                   |
| `DiscussionDetail.tsx`     | Full text, source, date, type, tags, "Why it matched", and the reply area                                        |
| `EligibilityLabel.tsx`     | "Draft allowed" or "Draft blocked", with an icon and words (never colour alone)                                  |
| `DiscussionsView.test.tsx` | Search flow, errors, source switching, blocked discussions                                                       |

## What `DiscussionsView` does

- Shows a badge: **"Demo data: synthetic discussions"** or **"Live: public Bluesky posts"**. Demo data is never presented as live.
- `runSearch` saves the query to recent searches, clears the selection and calls the hook.
- Changing the source drops the old results, because they belong to the other source.
- On mobile it shows the list or the detail, with a "Back to results" button. On large screens it shows both.
- A recent search from the Overview arrives as `initialQuery` and runs once on mount.

## What `DiscussionDetail` does

- **Why it matched** shows the server's sentence plus a reminder that it says nothing about the person.
- If `draftEligible` is false it shows the server's `ineligibleReason` and **no editor at all**. The gate is also enforced on the API.
- If allowed, it renders `DraftEditor` with `key={discussion.id}`, so switching discussions never carries over a half-edited reply.
- The target sent to the API depends on the data: `{discussionId}` for synthetic posts, `{content}` for live posts (never stored).
- Live posts show a "View public post" link with `rel="noopener noreferrer"`.
