import { readFileSync } from "node:fs";

/** Stands for the newest live Hands-on Experiment, whichever it is that day. */
const NEWEST = "newest";

/** What every page is built from, besides its own Experiment. */
const SHARED =
	/^(apps\/web|packages|patches)\/|^(package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|turbo\.json|\.nvmrc|\.npmrc)$/;

/**
 * Which Hands-on Experiments a pull request plays the visits of, as `SMOKE_VISITS`: those it changes, and the newest
 * one when it changes shared code. Undefined for a change that reaches no page: that asks for the full run, which Turbo
 * already has from main.
 */
export function visitsFor(files: string[]): string | undefined {
	const changed = files.flatMap((file) => /^experiments\/([a-z0-9-]+)\//.exec(file)?.[1] ?? []);
	const shared = files.some((file) => SHARED.test(file)) ? [NEWEST] : [];
	const names = [...new Set([...changed, ...shared])].sort();

	return names.length > 0 ? names.join(" ") : undefined;
}

type Entry = { slug: string; preview: boolean; experiment: { published: string } };

/** Whether to play an Experiment's visits. Without `SMOKE_VISITS`, as on main and by hand, all are played. */
export function playsVisits(entry: Entry, entries: Entry[], asked: string | undefined) {
	if (asked === undefined) {
		return true;
	}

	const names = asked.split(" ");
	const [newest] = entries
		.filter((e) => !e.preview)
		.sort((a, b) => b.experiment.published.localeCompare(a.experiment.published));

	return names.includes(entry.slug) || (names.includes(NEWEST) && entry === newest);
}

// Run by CI: reads the changed files, one per line, and writes the line for $GITHUB_ENV, or nothing.
if (process.argv[1] === import.meta.filename) {
	const names = visitsFor(readFileSync(0, "utf8").split("\n"));

	if (names) {
		console.log(`SMOKE_VISITS=${names}`);
	}
}
