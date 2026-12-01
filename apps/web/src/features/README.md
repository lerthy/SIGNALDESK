# features/

Code is grouped by what the user does, not by file type. Each folder holds its components, hooks and tests.

```
features/
├── search/        SearchBar, useDiscussionSearch
├── discussions/   DiscussionsView, DiscussionList, DiscussionDetail, EligibilityLabel
├── drafts/        DraftEditor, DraftLibrary, DraftCard, labels
└── overview/      OverviewView
```

## The main user journey

```
OverviewView ──recent search──▶ DiscussionsView
                                  ├─ SearchBar            (type, pick source, submit)
                                  ├─ useDiscussionSearch  (calls the API, holds the state)
                                  ├─ DiscussionList       (results, one row each)
                                  └─ DiscussionDetail     (why it matched, eligibility)
                                       └─ DraftEditor     (tone, generate, edit, save)
                                                │
                                                ▼
                                          DraftLibrary ── DraftCard (review, edit, delete)
```

## Folder guides

| Folder         | Read                                           |
| -------------- | ---------------------------------------------- |
| `search/`      | [search/README.md](search/README.md)           |
| `discussions/` | [discussions/README.md](discussions/README.md) |
| `drafts/`      | [drafts/README.md](drafts/README.md)           |
| `overview/`    | [overview/README.md](overview/README.md)       |
