---
name: verify
description: Prove that a visual change works by using the site like a visitor. Opens the changed pages on a phone and a desktop, in light and dark, clicks, types, uses the keyboard, hurries, then reports what works and what is broken, with screenshots. Use before each pull request that changes what a visitor sees, or when asked to verify, try or check a page. Not a code review (`code-review`), and not for a figure's drawing quality (`experiment-visualization`).
---

# Verify

Tests check what someone thought of. Here you use the page and look at it.

`apps/web/scripts/verify.ts` does the repeated work: it builds and serves the site on port 3215, uses the pages, then stops its browsers and its server. You choose the pages, write what a visitor does with the change, and look at the pictures.

## 1. Choose the pages

Read `git diff main...HEAD --stat` and the uncommitted changes. For each changed file, find the pages that show it:

- A page or its own component: that page.
- A shared component, a style or the design system: search the repo for its uses, and take one page of each kind (`/`, `/experiments`, `/factory`, a Step).
- An Experiment: each Step that changed, plus the first and the last. A Hands-on Experiment has one page: `/<slug>`, or `/preview/<slug>` while it isn't live.

Write down the pages the change touches that you won't open. They go in the report.

## 2. Write the scenario

Do what the change is for: click it, type in it, open it, close it, then check what the visitor should see. Save it in your scratch folder, not in the repo. It needs no imports:

```js
export default async function ({ page, path, view, shot, ok, broken }) {
	if (path !== "/experiments") return;

	await page.getByRole("button", { name: /Search Experiments/ }).click();
	await page.getByRole("combobox").fill("cache");
	await shot("search-open");

	if ((await page.getByRole("option").count()) === 0) broken("searching “cache” finds nothing");

	ok("searched for “cache”");
}
```

`page` is a Playwright page. The scenario plays on every page given, in the four looks and with reduced motion. `view` says which: `phone-light`, `phone-dark`, `desktop-light`, `desktop-dark` or `reduced-motion`. Include the hurried version of your change too: click it twice, close it while it opens.

## 3. Run

```sh
cd apps/web && node scripts/verify.ts /experiments /before-you-click/2 --do <scratch folder>/scenario.mjs
```

On every page the script also does this by itself:

| Round | What it does |
|---|---|
| Four looks | 360 px and 1440 px, light and dark: scrolls to the end, checks nothing scrolls sideways, takes a picture of the first screen and of the whole page |
| Keyboard | Tabs through the page and checks that focus shows; on a Step, uses the arrow keys |
| Reduced motion | Checks that the page comes to rest, at first and after your scenario |
| Hurry | Clicks fast and repeatedly, goes Back, reloads, also in the middle of a move |

Console and page errors count as problems in every round. It exits with 1 if it finds any. The report and the pictures are in `apps/web/test-results/verify/`, which is not committed and is emptied by the next run.

AI Demos play their Replay: the script swaps the AI key for a wrong one, so that fast clicks cost nothing. A change to a real Run needs a check of its own.

## 4. Look

Open every screenshot. The script can't see a wrong colour, cut text, an overlap or an empty box. Compare the phone with the desktop, and light with dark. In a whole-page picture (`look`), a bar fixed to the screen lands in the middle of the page: judge it on `first-screen` instead. In a scenario, `shot(name, "screen")` takes only the screen.

For each problem, find the cause before you report it. If it's the change's fault, fix it and run again. If it was there before the change, say so. If the check itself is wrong, fix the check.

## 5. Report

```md
## Verified like a visitor

**Tried:** the pages, and what you did on them, in a few lines.
**Works:** only what you did and saw.
**Broken:** what, where (page, size, theme), and whether it was there before. "Nothing found" if so.
**Not opened:** pages the change touches that you didn't open, and what a headless browser can't show (a real phone, Safari, a live AI Run).
**Screenshots:** full paths of the ones worth looking at.
```

Never write that something works if you didn't open it. If a round stopped early, what came after it wasn't tried: say so.
