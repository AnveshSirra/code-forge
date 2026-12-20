# Git setup

GitHub CLI was not available when this file was written. To publish this
repository:

The intended remote is `https://github.com/AnveshSirra/mini-ide.git`. To publish
the current feature branch and open a pull request:

```powershell
git remote add origin https://github.com/AnveshSirra/mini-ide.git
git push -u origin HEAD
```

Create the repository on GitHub first if it does not exist. To publish the
initial `main` branch instead, run `git switch main` followed by
`git push -u origin main`.

In GitHub, open **Settings → Branches → Add branch protection rule** for
`main`. Require pull requests and require the CI status check to pass before
merging. Disable force pushes and branch deletion.

Never put a GitHub token in this repository or in chat. Authenticate with
GitHub's browser-based Git Credential Manager prompt.
