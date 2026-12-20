# Git setup

GitHub CLI was not available when this file was written. To publish this
repository:

1. Create an empty public repository named `mini-ide` on GitHub. Do not
   initialize it with a README, license, or `.gitignore`.
2. From the repository directory, run:

   ```powershell
   git remote add origin https://github.com/<YOUR-USERNAME>/mini-ide.git
   git branch -M main
   git push -u origin main
   ```

3. In GitHub, open **Settings → Branches → Add branch protection rule** for
   `main`. Require pull requests and require the CI status check to pass before
   merging. Disable force pushes and branch deletion.
4. Create feature branches from `main`, push them, and open pull requests back
   into `main`.

Never put a GitHub token in this repository or in chat. Authenticate with
GitHub's browser-based Git Credential Manager prompt.
