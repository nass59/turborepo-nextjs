# The learning layer

The Chapters, the "Behind this page" panel and the Story. The airline's code never refers to them ([ADR 0022](../../docs/adr/0022-next-airlines-replaces-experiment-site.md)).

To keep only the airline, delete:

- `packages/learning`
- `apps/web/app/template.tsx`, which puts the panel on every page
- `apps/web/app/story`
- `apps/web/tests/learning.test.ts`
- `@workspace/learning` in `apps/web/package.json`

Then run `pnpm install`.

To add a Chapter, add it at the end of `src/chapters.ts`, with its two pictures in `src/pictures`. `src/addresses.ts` says on which pages the panel shows it.

The links to the docs of Next.js and others are all in `src/docs.ts`. They can move, so check them now and then, and before adding a Chapter:

```sh
pnpm --filter @workspace/learning check-links
```

It isn't part of CI: a page that moves elsewhere should never block a pull request.
