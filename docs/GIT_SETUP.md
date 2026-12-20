# Git setup

GitHub CLI was not available when this file was written. The `origin` remote is
configured as `https://github.com/AnveshSirra/mini-ide.git`. The first
non-interactive push returned `Repository not found`; create that GitHub
repository or confirm access is granted, then publish the feature branch:

```powershell
git push -u origin feat/m0-foundation
```

If `origin` is not configured in a fresh clone:

```powershell
git remote add origin https://github.com/AnveshSirra/mini-ide.git
git push -u origin feat/m0-foundation
```

Create the repository on GitHub first if it does not exist. To publish the
initial `main` branch instead, run `git switch main` followed by
`git push -u origin main`.

In GitHub, open **Settings → Branches → Add branch protection rule** for
`main`. Require pull requests and require the CI status check to pass before
merging. Disable force pushes and branch deletion.

Never put a GitHub token in this repository or in chat. Authenticate with
GitHub's browser-based Git Credential Manager prompt.
