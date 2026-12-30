# Performance

How much the site may weigh, how to measure it, and what was tried. The map should keep gaining detail without getting slow.

## Measure

```sh
pnpm turbo run build --filter=web && node apps/web/scripts/measure.ts
```

It takes about 30 seconds and gives two tables: the pages (sizes, LCP, CLS, INP) and the map (draw calls, triangles, time per image, memory). Run it alone: another heavy program changes the times.

- **Sizes, draw calls and triangles** are the same on every run and every machine. Compare them freely.
- **Times** depend on the machine, and change from run to run: the same map took 5 to 7 ms. To compare two versions, build both and take turns (old, new, old, new), at least four times each. Build with `--force`, and check the draw calls: Turbo can say it restored a build and leave the other one in place.
- **"JS + card"** waits for the graphics card after each image. It isn't what a visitor waits for, but it shows a gain that 60 images a second hides.
- **The phone** is a phone's screen on this computer. Its slower processor shows in how long the map takes to start, not in the time per image: Chromium slows a page by pausing it, which misses tasks of about 1 ms. Its graphics card is the computer's. No real phone has been measured yet.

## Budgets

`apps/web/tests/budget.test.ts` checks them in CI: only what is the same on every run.

| What | Today | At most |
|---|---|---|
| HTML of the home page (gzip) | 28 kB | 33 kB |
| HTML of an Island's page (gzip) | 13 to 15 kB | 18 kB |
| HTML of the ticket's page (gzip) | 9 kB | 11 kB |
| HTML of the About page (gzip) | 12 kB | 14 kB |
| HTML of the baggage rules (gzip) | 13 kB | 15 kB |
| Scripts an Island's page starts with (gzip) | 221 kB | 250 kB |
| The drawing of one Island (gzip) | 1 to 2 kB | 3 kB |
| The whole map, draw calls for one image | 147 | 170 |
| The whole map, triangles for one image | 113,000 | 130,000 |

A budget is passed? First look for what can be drawn with less: the list below. Raise it only for a detail that is worth it, and say so in the pull request.

## What helped (2026-12-30)

| What | Before | After |
|---|---|---|
| Draw calls, whole map | 326 | 147 |
| Draw calls, one Island on a phone | 252 | 97 |
| Triangles, one Island on a phone | 92,000 | 81,000 |
| HTML of Maravelle's page | 326 kB, 35 kB gzip | 99 kB, 15 kB gzip |
| HTML of the home page | 380 kB, 47 kB gzip | 153 kB, 28 kB gzip |

- **One shape for what moves as a whole** (`assemble` in `scene/build.ts`). The clouds, the plane, its trail, the boats and the lighthouse were more than 100 separate parts, and most were drawn a second time for their shadow. The trees and houses, already copies of one shape, were not the problem.
- **Culling by Island.** three.js skips the copies on an Island that is out of view.
- **Drawings in SVG files** (`app/drawings`). Inline, each was in the page twice: as HTML and in React's data. `<use>` lets the file read the page's CSS variables, so day and night still work. The browser keeps the files from page to page. On a phone the home page still downloads the six it hides, 9 kB in all.

In time, on a fast computer, four turns each: JavaScript took 1.9 ms an image instead of 2.4, less in all four. With the graphics card it took less in three turns out of four, about 5.1 ms instead of 5.8. On a phone's screen the times say nothing either way. The gain that is sure is the number of calls; what it is worth on a real phone is still to be measured.

Pictures of the map and the Islands' pages, before and after, differ on 0.04% of their pixels at most, on the edges of shapes.

## What didn't help

- **Shadows drawn for every second image.** An image without them takes about 1 ms less, so 10% on average, but the slowest image is as slow as before, and images of uneven length are what makes a slow phone stutter.

## Not tried yet

The land is now most of what is drawn: 3,872 triangles an Island, twice with its shadow. In the order they seem worth trying, once a real phone shows a need: fewer pixels when images come late, simpler land and trees for far Islands, shadows only for the Island on the screen. Impostors, baked light and streaming are more work, for a map that starts in a quarter of a second on a computer.
