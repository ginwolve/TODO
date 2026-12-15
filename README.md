# Daily Todo

A minimal, read-only Todo dashboard for GitHub Pages. Markdown files are the source of truth; the dashboard fetches and displays them.

## Features

- Light, responsive dashboard.
- Reads `TODO.md`, `INBOX.md`, and `daily/INDEX.md`.
- Displays task completion, priority, category, due date, inbox items, and daily history.
- No framework, build step, database, backend, or API token.
- Read-only by design: edit Markdown locally, then commit and push.

## Repository structure

```text
daily-todo/
├── index.html
├── README.md
├── TODO.md
├── INBOX.md
├── daily/
│   ├── INDEX.md
│   └── YYYY/
│       └── MM/
│           └── YYYY-MM-DD.md
└── assets/
    └── js/
        └── app.js
```

## Quick start

1. Create a **private** GitHub repository named `daily-todo`.
2. Copy these files into the repository.
3. Edit `TODO.md` and `INBOX.md` with your real tasks.
4. In GitHub, open **Settings → Pages**.
5. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, then Save.
6. Open the published Pages URL.

For a private repository, confirm the GitHub Pages availability and visibility options for your GitHub plan and organization. If Pages cannot be published privately, use a public repository only with non-sensitive content, or keep the dashboard local.

## Markdown task format

The dashboard recognizes standard Markdown checkboxes and optional metadata comments:

```markdown
- [ ] [P1] Finish the project milestone <!-- category: Work | due: 2026-12-20 -->
- [ ] [P2] Review notes <!-- category: Learning -->
- [x] [P3] Completed task <!-- category: Personal -->
- [ ] [P1] Follow up with reviewer <!-- category: Work | status: waiting -->
```

Supported fields:

- Checkbox: `[ ]` open, `[x]` completed.
- Priority: `[P1]`, `[P2]`, `[P3]`.
- `category`: displayed as a category label.
- `due`: ISO date, `YYYY-MM-DD`.
- `status`: use `waiting` or `blocked` to show a status label.

Tasks without a due date are included in the dashboard's "Today's priorities" section as well as "All active tasks". Add a due date to control which date they are associated with.

## Daily history

Create daily notes under `daily/YYYY/MM/YYYY-MM-DD.md`. Add a matching link to `daily/INDEX.md`:

```markdown
- [2026-12-16](2026/12/2026-12-16.md)
```

The dashboard reads this index to show the latest daily notes. Keep newest entries at the top.

## Configure paths

If the repository files are in the root and the site is published from the repository root, the default paths work.

If you publish from a subdirectory or move files, edit the `CONFIG` object near the top of `assets/js/app.js`.

## Daily Git workflow

```bash
git pull --rebase
# Edit TODO.md, INBOX.md and daily notes
git status
git diff
git add TODO.md INBOX.md daily/
git diff --cached
git commit -m "daily: YYYY-MM-DD"
git push
```

## Important: read-only

The website does not edit repository files and does not contain a GitHub token. This is intentional: a static GitHub Pages site cannot safely hold a write credential. Make changes in your local clone and push them with Git.

## Limitations

- GitHub Pages is static hosting; updates appear after GitHub Pages deploys the latest commit. Use Refresh if the page is already open.
- Browser caching or deployment delay may briefly show older content.
- The dashboard reads the daily history list from `daily/INDEX.md`; it does not scan folders automatically.
- Do not put passwords, tokens, private keys, or sensitive company information in a public repository.
