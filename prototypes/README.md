# Five prototypes of the home page

Throwaway sketches, to choose a direction for Next Airlines. They share the islands in `apps/web/lib/islands.ts` and nothing else with the site. They never go to `main`.

```sh
cd prototypes
pnpm install --ignore-workspace
pnpm build
open dist/1-archipelago.html
```

The bar at the top right moves between them.

1. **Archipelago**: a toy map in 3D, with a plane you can steer and a time of day.
2. **Departures**: a split-flap board, where even the drawings are flaps.
3. **Window seat**: the view from a cabin window. Pulling the shade changes the hour.
4. **The ticket**: a sheet of paper you fill in and tear.
5. **Pool**: inflatable islands you can push around.

`node shoot.mjs <folder> 1-archipelago ...` takes a desktop and a phone picture of each one named.
