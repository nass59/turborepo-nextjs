# Issue tracker: GitHub

Issues and PRDs for this repo live as GitHub issues. Use the `gh` CLI for all operations.

## Conventions

- **Create an issue**: `gh issue create --title "..." --body "..."`. Use a heredoc for multi-line bodies.
- **Read an issue**: `gh issue view <number> --comments`, filtering comments by `jq` and also fetching labels.
- **List issues**: `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'` with appropriate `--label` and `--state` filters.
- **Comment on an issue**: `gh issue comment <number> --body "..."`
- **Apply / remove labels**: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`
- **Close**: `gh issue close <number> --comment "..."`

Infer the repo from `git remote -v` — `gh` does this automatically when run inside a clone.

## Size a ticket before creating it

The factory takes a ticket of about 1,500 changed lines, tests and stories included, however many files they touch. The limit is in step 2 of `workers/triager/worker.md`, with its exceptions. A bigger one comes back without any code written.

1. Estimate the lines from the code, not from the idea.
2. If it is too big, split it into 2 to 6 slices, as few as the limit allows, in the order to build them. Each one works alone once the ones it needs are merged, and goes through every layer it needs: never one slice per layer.
3. Show the slices to the Maintainer before creating anything.
4. Create the big ticket, then each slice under it, in order: `gh issue create --parent <big> --title "..." --body "..."`. A slice that needs an earlier one also gets `--blocked-by <earlier slice>`. Its text must stand on its own, because triage sees only that slice.

Leave out what the factory can't push, such as `.claude/`, `workers/`, `factory.yaml` and `.github/`: put it in a ticket done by hand. Never add the trigger labels: the Maintainer does.

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## When a skill says "fetch the relevant ticket"

Run `gh issue view <number> --comments`.
