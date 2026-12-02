# app/

The shell of the application.

| File            | What it does                                                                      |
| --------------- | --------------------------------------------------------------------------------- |
| `App.tsx`       | Holds the current view and renders `Sidebar` plus the active page                 |
| `AboutView.tsx` | Static page: what it does, what it never does, how matching works, about the data |
| `App.test.tsx`  | Opens on Overview, keeps results when you leave and return, runs a recent search  |

## How `App` chooses what to show

```tsx
{view === 'overview' && <OverviewView onSearch={openSearch} />}
<div hidden={view !== 'discussions'}><DiscussionsView key={searchRequest?.id} .../></div>
{view === 'drafts' && <DraftLibrary />}
```

- **Overview and Drafts unmount** when you leave, so they fetch fresh data on return.
- **Discussions stays mounted** and is only hidden. Switching tabs must not wipe results or an unsaved reply.
- `openSearch(query)` stores `{query, id: Date.now()}`. Changing `id` changes the `key`, which remounts `DiscussionsView` and runs that query once. This is how a recent search on the Overview opens the Discussions page.
- On large screens the layout is a two-column grid (sidebar and content). On small screens the sidebar becomes a top bar.
