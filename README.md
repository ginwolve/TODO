# Daily Tasks

A read-only GitHub Pages dashboard powered by daily Markdown files.

For the full usage guide in Vietnamese (workflows, filters, edge cases, limitations and extension ideas), see [USER_GUIDE.md](USER_GUIDE.md).

## How it works

- Each date has one Markdown file under `daily/YYYY/MM/YYYY-MM-DD.md`.
- The date is inferred from the filename.
- On every push to `main`, GitHub Actions scans `daily/` and generates `daily/manifest.json` during deployment.
- The dashboard reads the manifest and Markdown files. You do not need to maintain a task index manually.
- `INBOX.md` is for unscheduled ideas.
- The website is read-only. Edit Markdown locally, commit, and push.

## Publish with GitHub Pages

1. Create a GitHub repository, e.g. `daily-todo`.
2. Push this project to the `main` branch.
3. Open **Settings → Pages**.
4. Under **Build and deployment → Source**, choose **GitHub Actions**.
5. Wait for the workflow in **Actions** to finish.
6. Open `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.

## Daily workflow

Create a file such as `daily/2026/12/2026-12-17.md`:

```md
# Thursday, 2026-12-17

## Priorities

- [ ] [P1] Most important task
- [ ] [P2] Second priority

## Other tasks

- [ ] A normal task <!-- category: Work -->
- [>] A task currently in progress <!-- category: Personal -->
- [x] A completed task <!-- category: Learning -->
```

Then commit and push. GitHub Actions discovers the new file automatically.

## Task syntax

- `[ ]` Remaining — not started.
- `[>]` Active — in progress.
- `[x]` Completed.
- `[P1]`, `[P2]`, `[P3]` — priority. If omitted, defaults to P3.
- `<!-- category: Work -->` — optional category metadata.

Examples:

```md
- [ ] [P1] Finish the Math model <!-- category: Work -->
- [>] [P2] Study Go <!-- category: Learning -->
- [x] [P3] Clean up downloads <!-- category: Personal -->
```

Use one task per Markdown checkbox line. Keep the date in the filename exactly as `YYYY-MM-DD`.

## Dashboard sections

- Filtered tasks: combined view driven by the filter bar (category, scope, and show/hide done).
- Today: today's tasks, sorted by open status first, then P1 → P2 → P3. Completed tasks appear here when **Show done** is on.
- All Not Done: all Remaining and Active tasks from daily notes and `INBOX.md`.
- This Week: open tasks from Monday through Sunday (with date range).
- This Month / This Year: open tasks in the current calendar month/year.
- Last N Days: open tasks in the last N calendar days, inclusive of today. Change N on the dashboard (1–365).
- Task overview: Active, Completed, Remaining, Total, and completion % for All, Today, Week, Month, Year, and Last N days (follows search + category).
- Inbox: tasks in `INBOX.md`.
- Daily History: browse all dated notes (follows search + category).

## Filter bar

- **Category**: filter by `<!-- category: ... -->` value, including “No category”. The dropdown always shows every category found in daily notes and `INBOX.md`.
- **Scope**: All, Today, This week, This month, This year, Inbox.
- **Show done**: Off hides completed tasks in task lists (default); On includes them. Task overview and Daily history keep full counts.
- The active combination (including search text) is summarized inline above the task list.

## Notes

- The date boundaries use the viewer's local timezone.
- The dashboard never changes Markdown files and does not write back to GitHub.
- GitHub Actions must be enabled for the repository.
- If using a private repository, confirm that your GitHub plan and organization settings allow GitHub Pages.
- For local preview, run `python3 scripts/build_manifest.py` after adding/removing daily files, then serve the folder with a static server (for example `python3 -m http.server`).
- `scripts/build_manifest.py` warns and exits with an error if a daily note filename does not match `YYYY-MM-DD.md`, is not a real calendar date, or is not under `daily/YYYY/MM/`.
- Keyboard shortcuts: `/` focuses search, `Esc` clears it when the search box is focused.
- Filter choices are session-only (not written back to Markdown or GitHub).
