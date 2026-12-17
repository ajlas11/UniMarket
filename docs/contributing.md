# Team workflow

Two frontend developers own the React workspace. Two backend developers own Express modules. The database and integration developer coordinates Prisma and cross-workspace contracts. The QA and full-stack support developer maintains test coverage and assists with integration. Agree on ownership before starting a task.

After the baseline is approved and develop is available, start each task from updated develop.

```sh
git switch develop
git pull --ff-only origin develop
git switch -c feature/short-name
```

Use English identifiers, PascalCase React components, camelCase functions and Slovenian visible copy. Add dependencies to the relevant workspace with `npm install <package> -w frontend` or the backend equivalent. Include lockfile updates.

Run lint, tests and build from the root. Review the diff for secrets and unrelated changes. Push only your feature branch and open a PR into develop. Describe changes, verification, any contract changes and screenshots for UI work. Require approval from at least one teammate before merging any PR, including release PRs from develop into main. Resolve review comments and rerun checks after changes. Configure repository branch protection for main and develop to enforce review on GitHub.
