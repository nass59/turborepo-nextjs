# Code standards

How code is written here, by people and agents alike. The goal: code that is robust, reads like a book, and lets you add, change or delete one thing without breaking anything unrelated.

When a tool enforces a rule, the tool is the source of truth. This doc only names it.

## Enforced by tools

| Rule | Where |
|---|---|
| Strict TypeScript (`strict`, `noUncheckedIndexedAccess`, …) | `packages/typescript-config/base.json` |
| Formatting, tabs | `vp check` (`fmt` in `vite.config.ts`) |
| Braces on every `if`, `else` and loop | `vp check` (`curly`) |
| A blank line before `return`, `if`, loops, `switch`, `try`, and after a block | `vp check` (`readable/blank-lines`, `packages/lint-rules`) |
| Named colours and short scales for spacing, text, corners and motion ([design rules](design-rules.md)) | `vp check` (`design/*`, `packages/lint-rules`; `shadcn/*`) |
| Dependencies point one way: `apps/*` → `experiments/*` → `packages/*` | `pnpm boundaries` (tags in each `turbo.json`) |
| Every skill `CLAUDE.md` names is tracked by git | `pnpm lint` (`apps/web/scripts/skill-paths.ts`) |
| Consistent dependency versions | `pnpm check-dependencies` (sherif) |
| Zero lint and type warnings | CI |

`pnpm lint` runs `vp check`, then `apps/web/scripts/skill-paths.ts`; there is no `pnpm check`. Run `pnpm typecheck`, not only the web app's `tsc`: each Experiment is type-checked on its own with an ES2022 lib, so code that passes in `apps/web` can fail there (`findLast`). `apps/web/generated/experiments.ts` is generated and gitignored. `dev`, `build` and `typecheck` rebuild it; after editing an Experiment's data or Demo otherwise, run `node scripts/registry.ts` in `apps/web`.

`pnpm format` fixes the formatting rules. Run it twice if a new block appears: the blank line after it comes on the second pass.

Every new workspace package gets a `turbo.json` with its tag (`app`, `experiment` or `package`); copy one from a sibling.

## Robustness

Adapted from NASA/JPL's "Power of 10" for TypeScript.

- **Simple control flow.** Return early. Keep nesting to two levels or fewer. No clever one-liners.
- **Bounded loops.** Every loop and recursion has an obvious end. No `while (true)` without a cap.
- **Short functions.** About one screen (~60 lines). A component that is only markup may be longer.
- **Check at trust boundaries, trust the types inside.** Trace JSON, Run responses, env, network and files are parsed with a schema that fails loudly. Code behind that parser does not re-check.
- **Smallest scope.** `const` by default. No module-level mutable state. Export only what another file imports.
- **Handle every result.** No floating promises, no empty `catch`. Handle the failure or let it throw.
- **Few escape hatches.** Each `any`, `as` or `!` has a comment saying why it is safe.

## Readable like a book

- Group a function's lines into short paragraphs, one idea each, separated by a blank line.
- Names over comments. A comment says *why*, never *what*.
- No nested ternaries; one `?:` at most per expression.
- Tests follow the same rules, with arrange, act and assert separated by blank lines.

## Tests

The tools are set by ADR 0016: Vitest for logic, one generic browser smoke check.

- **New logic ships with tests**, written against its public functions, not its internals: `story.ts`, parsers, `lib/` helpers, `record` transforms.
- **Every bug fix starts with a failing test** that reproduces the bug.
- **Test behaviour, not implementation.** No snapshots. Mock only the network, the clock and the file system, never our own modules. A refactor that keeps behaviour breaks no test.
- **Every Experiment is tested on two real recordings** (its Reference Trace and a second one in `fixtures/`), so a Step that only works on one set of timings fails.
- **A test never types a value from the Reference Trace.** The Retest re-records it, so timings and random Demo data change. Read the value from the Trace (`Math.round(hole.t)`), or assert on a fixture, whose values are fixed.
- **Test names read like specs:** `it("shows the remote hit on the CI runner")`.
- **Browser checks (Playwright):** query by role or `{ visible: true }`, and scope text queries to the element under test: Step text and titles render in several places. After a URL change, poll for the new DOM. To check a visual change like a visitor, use the `verify` skill; run any other one-off script from `apps/web/scripts/` and delete it afterwards. Headless Chromium can't show GPU raster glitches, so say so in the PR rather than claiming one is fixed.
- **No coverage gate.** The rules above, checked in review, protect better than a percentage.

## Performance

- **Big O notes only where n can grow:** Trace events, the registry, the search index, feed items. Also on a nested loop, a recursion, a sort or a search, or where a structure was chosen for its complexity. The note gives time (and space if it matters), the size of n, and how to scale:

  ```ts
  // O(n log n) in events; n < 200 per Trace, so sorting on every render is fine.
  ```

- **Pick the right structure up front** (a `Map` for lookups, not `.find()` in a loop). It costs nothing.
- **No micro-optimisation without a measurement.** Memoisation, caching or hand-tuned loops need a comment saying what was measured.
- **Web performance** follows the `nextjs-app-architecture` skill: Server Components by default, `"use client"` only on the small piece that needs it.

## Architecture

- **Reuse before writing.** Search the repo for a helper, type or pattern that already does the job, then the platform and the installed dependencies, before adding code or a package.
- **Delete rather than add.** Prefer the change that removes code. Fix a bug once, in the shared function, not in each caller.
- **Check uses with a text search.** Before renaming or deleting something shared, search the whole repo for its name. The language server's references can miss packages it hasn't loaded.
- **A change stays local.** Adding, changing or deleting an Experiment touches only `experiments/<slug>/` (ADR 0015). If one Experiment needs an edit in `apps/web`, the generic code is missing something: fix it generically, never with `if (slug === …)`.
- **Dependencies point one way:** `apps/*` → `experiments/*` → `packages/*`. An Experiment never imports another Experiment; a package never imports an app or an Experiment.
- **Pure core, I/O at the edges.** Logic is pure functions that are easy to test. File system, network and clock stay in thin outer layers.
- **Deep modules.** A small interface with real behaviour behind it. SOLID where it pays: one responsibility per module, I/O behind a parameter so tests can swap it. No interface with a single implementation, no factory "for later".
- **Duplication.** Copying once is fine. The second identical copy of code that must stay in sync becomes a shared package. Code that only looks alike waits for a third use to show the right shape.
- **No barrel files.** Import from the file that defines the thing. A package's own entry point in `package.json` `exports` is fine; import the design system only through its exports.

## Existing code

Judgement rules apply when you touch the code: a PR brings the parts it edits up to standard. No style-only refactor of code that has no tests.
