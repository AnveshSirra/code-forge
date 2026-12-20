# Daily workflow for Mini IDE

A short routine so the project moves forward a little every day and stays healthy. Real commits come from real changes: pick a small task, finish it, push it.

## One-time setup
```bash
git init
git add .
git commit -m "chore: initial commit of prototype"
gh auth login                                   # once, in your terminal
gh repo create mini-ide --public --source=. --remote=origin --push
```
No GitHub CLI? Create an empty repo on github.com, then:
```bash
git remote add origin https://github.com/<you>/mini-ide.git
git branch -M main
git push -u origin main
```
Sign in through the browser prompt or an SSH key. Never paste tokens into chats or code.

## Every day (15 to 60 minutes)
```bash
git checkout main && git pull
git checkout -b feat/<small-task>
```
1. Open `ROADMAP.md` and pick one small task: a bug, a shortcut, a setting, a test, a doc fix, or one SRS requirement slice.
2. Implement it. Run `npm run lint && npm test`, then `npm run dev` and try it by hand.
3. Commit in small steps:
```bash
git add -A
git commit -m "feat(explorer): add rename with F2"
git push -u origin HEAD
```
4. Add one line to `docs/DAILY_LOG.md`: date, what changed, what is next.
5. Open a PR (`gh pr create --fill`). When CI is green, squash-merge it.

## Every week
- Merge or close Dependabot PRs.
- Triage issues, update `ROADMAP.md`.
- If there are fixes on `main`: `git tag v0.x.y && git push --tags` to publish a release (the release workflow builds installers).

## Every month
- Update Electron and Monaco, then re-check startup time and memory against the SRS targets.
- Review security advisories (`npm audit`).

## Task ideas for quiet days
Add a keyboard shortcut, write a missing unit test, improve an error message, add a theme, speed up one slow operation, fix an accessibility label, write documentation for one feature, add a sample extension.

## Prompt to paste into the agent each day
```
Follow DAILY_WORKFLOW.md. Sync with main, read ROADMAP.md and docs/DAILY_LOG.md,
and pick the next small task (about 30 to 60 minutes of work). Create a branch,
implement it with tests, run lint, tests and the app, commit with Conventional
Commits, push, open a PR, and add a line to docs/DAILY_LOG.md. Only commit real,
working changes. Finish with a summary: what changed, what is next, and anything
I must do manually.
```

## Can it run by itself?
A coding agent only works while you have a session open, so the daily prompt above is how you trigger it. For automatic upkeep, GitHub can run Dependabot and the weekly test workflow on a schedule without you, but those only update dependencies and run checks, not new features.
