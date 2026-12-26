"use client";

import { isFinished, useLoaded, useVisitor } from "@/lib/visitor";

type Countable = { slug: string; finishedAt: number };

/**
 * A stack tile's tally: "5 of 18 Finished". Hidden, its space kept, until the stored progress loads,
 * so nothing shifts; and for a visitor who hasn't started any Experiment, to whom "0 of 18" means nothing.
 */
export function StackTally({ experiments }: { experiments: Countable[] }) {
	const visitor = useVisitor();
	const loaded = useLoaded();
	const done = experiments.filter((e) => isFinished(visitor, e)).length;
	const played = Object.keys(visitor.progress).length > 0;

	return (
		<span
			aria-hidden={!(loaded && played)}
			// Lets a test wait until stored progress has been read, before checking what it shows.
			data-loaded={loaded || undefined}
			className={`font-mono text-muted-foreground text-xs ${loaded && played ? "" : "invisible"}`}
		>
			{done} of {experiments.length} Finished
		</span>
	);
}
