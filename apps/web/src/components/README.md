# components/

Small pieces shared by more than one feature. A component used by only one feature lives in that feature's folder instead.

| File               | Props                               | What it does                                                                                            |
| ------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `Sidebar.tsx`      | `current`, `onNavigate`             | Logo, the four navigation buttons, and the "Nothing is ever sent" reminder                              |
| `StateMessage.tsx` | `Icon`, `title`, `tone`, `children` | One layout for idle, empty and error messages. Errors get `role="alert"`                                |
| `CopyButton.tsx`   | `text`                              | Copies to the clipboard, shows "Copied" for 2.5 s, shows a manual-copy hint if the clipboard is blocked |

## Notes

- `Sidebar` exports the `View` type (`overview`, `discussions`, `drafts`, `about`). `App` uses it.
- The active nav item uses `aria-current="page"`, and Tailwind styles it with `aria-[current=page]:`. The state is the style hook, so there is no extra class logic.
- Icons are decorative, so they carry `aria-hidden="true"`.
- `CopyButton` clears its timer in the `useEffect` cleanup. Without that, a timer could update an unmounted component.
