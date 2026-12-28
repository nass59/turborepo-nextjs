import { readdirSync } from "node:fs";
import { join } from "node:path";
import { hasVersion, previewDir, testedOn } from "./check.ts";

// Prints each Experiment's Tested On as JSON, { slug: { next: "16.5.0" } }, so the
// Retest can compare before and after a bump. Run from the repo root.
const root = join(process.cwd(), "experiments");
const slugs = readdirSync(root, { withFileTypes: true })
	.filter((d) => d.isDirectory())
	.map((d) => d.name)
	// A folder with neither is not on the site: the Retest would fail on its missing `check`.
	.filter((slug) => hasVersion(join(root, slug)) || previewDir(join(root, slug)))
	.sort();

console.log(JSON.stringify(Object.fromEntries(slugs.map((s) => [s, testedOn(join(root, s))]))));
